# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""知识库 CRUD 与 Qdrant collection 管理。"""

import shutil
import uuid
from pathlib import Path

from arq.connections import ArqRedis
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.config import Settings
from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.db.models import ApiKey, Chunk, Document, IndexTask, KnowledgeBase, SystemConfig
from rebiu.db.models.enums import KnowledgeBaseStatus
from rebiu.providers.vector.qdrant import QdrantVectorStore
from rebiu.schemas.knowledge_base import KnowledgeBaseCreate, KnowledgeBaseUpdate
from rebiu.services.config_resolver import kb_overrides_require_rebuild
from rebiu.schemas.embedding_config import parse_embedding_config
from rebiu.services.document_pipeline import clear_arq_job_keys
from rebiu.services.indexing import enqueue_kb_rebuild
from rebiu.services.document import refresh_kb_document_counts
from rebiu.services.kb_config_overrides import normalize_kb_config_overrides
from rebiu.services.storage_layout import resolve_storage_layout
from rebiu.services.providers_factory import load_system_config
from rebiu.services.preview_cache import invalidate as invalidate_preview_cache

ARQ_QUEUE_NAME = "arq:queue"


def apply_open_api_status_change(
    kb: KnowledgeBase,
    requested: KnowledgeBaseStatus,
) -> KnowledgeBaseStatus:
    """Admin 开放面启停：disabled 与从 disabled 恢复 ready/empty。"""
    if requested == KnowledgeBaseStatus.DISABLED:
        if kb.status == KnowledgeBaseStatus.REBUILDING:
            raise AppError(
                ErrorCode.KNOWLEDGE_BASE_UNAVAILABLE,
                "Cannot disable open API while knowledge base is rebuilding",
                status_code=409,
            )
        return KnowledgeBaseStatus.DISABLED

    if requested in (KnowledgeBaseStatus.READY, KnowledgeBaseStatus.EMPTY):
        if kb.status != KnowledgeBaseStatus.DISABLED:
            raise AppError(
                ErrorCode.VALIDATION_ERROR,
                "Open API can only be re-enabled from disabled status",
                status_code=400,
            )
        return (
            KnowledgeBaseStatus.READY
            if kb.ready_document_count > 0
            else KnowledgeBaseStatus.EMPTY
        )

    raise AppError(
        ErrorCode.VALIDATION_ERROR,
        "Invalid status transition",
        status_code=400,
    )


async def list_knowledge_bases(
    session: AsyncSession,
    *,
    status: KnowledgeBaseStatus | None = None,
) -> tuple[list[KnowledgeBase], int]:
    query = select(KnowledgeBase)
    if status is not None:
        query = query.where(KnowledgeBase.status == status)
    total = await session.scalar(select(func.count()).select_from(query.subquery())) or 0
    items = list((await session.scalars(query.order_by(KnowledgeBase.created_at.desc()))).all())
    if items:
        dirty = False
        for kb in items:
            before = (kb.document_count, kb.ready_document_count)
            await refresh_kb_document_counts(session, kb)
            if (kb.document_count, kb.ready_document_count) != before:
                dirty = True
        if dirty:
            await session.commit()
    return items, int(total)


async def get_knowledge_base(session: AsyncSession, kb_id: uuid.UUID) -> KnowledgeBase:
    kb = await session.get(KnowledgeBase, kb_id)
    if kb is None:
        raise AppError(ErrorCode.NOT_FOUND, "Knowledge base not found", status_code=404)
    return kb


async def create_knowledge_base(
    session: AsyncSession,
    payload: KnowledgeBaseCreate,
    vector_store: QdrantVectorStore,
    system_config: SystemConfig,
) -> KnowledgeBase:
    kb_id = uuid.uuid4()
    collection = f"kb_{kb_id}"
    kb = KnowledgeBase(
        id=kb_id,
        name=payload.name,
        description=payload.description,
        status=KnowledgeBaseStatus.EMPTY,
        config_overrides=payload.config_overrides,
        qdrant_collection=collection,
    )
    session.add(kb)
    await session.flush()
    embed_cfg = dict(system_config.embedding_config or {})
    if embed_cfg.get("vendor"):
        dim = parse_embedding_config(embed_cfg).dimension
    else:
        dim = int(embed_cfg.get("dimension") or 1536)
    await vector_store.ensure_collection(collection, dim)
    await session.commit()
    await session.refresh(kb)
    return kb


async def update_knowledge_base(
    session: AsyncSession,
    kb_id: uuid.UUID,
    payload: KnowledgeBaseUpdate,
    *,
    redis: ArqRedis | None = None,
) -> KnowledgeBase:
    kb = await get_knowledge_base(session, kb_id)
    old_overrides = dict(kb.config_overrides) if kb.config_overrides else None
    if payload.status is not None:
        await refresh_kb_document_counts(session, kb)
        kb.status = apply_open_api_status_change(kb, payload.status)
    if payload.name is not None:
        kb.name = payload.name
    if payload.description is not None:
        kb.description = payload.description
    if payload.config_overrides is not None:
        kb.config_overrides = normalize_kb_config_overrides(payload.config_overrides)

    needs_rebuild = (
        payload.config_overrides is not None
        and kb_overrides_require_rebuild(old_overrides, payload.config_overrides)
        and kb.ready_document_count > 0
        and kb.status != KnowledgeBaseStatus.DISABLED
    )
    if needs_rebuild:
        if kb.status == KnowledgeBaseStatus.REBUILDING:
            raise AppError(
                ErrorCode.KNOWLEDGE_BASE_UNAVAILABLE,
                "Knowledge base rebuild already in progress",
                status_code=409,
            )
        kb.status = KnowledgeBaseStatus.REBUILDING
        await session.commit()
        await session.refresh(kb)
        if redis is not None and kb.status != KnowledgeBaseStatus.DISABLED:
            await enqueue_kb_rebuild(redis, kb.id, session=session)
        return kb

    await session.commit()
    await session.refresh(kb)
    return kb


def _staging_collection_name(kb_id: uuid.UUID) -> str:
    return f"kb_{kb_id}_new"


def _remove_directory_tree(path: Path) -> None:
    if path.exists():
        shutil.rmtree(path)


async def _cancel_kb_arq_jobs(
    redis: ArqRedis,
    kb_id: uuid.UUID,
    document_ids: list[uuid.UUID],
) -> None:
    """取消重建与文档流水线队列任务，并清理 ARQ 残留键。"""
    job_ids = [f"rebuild:{kb_id}"]
    for doc_id in document_ids:
        job_ids.extend([f"doc:{doc_id}", f"chunk:{doc_id}", f"embed:{doc_id}"])
    for job_id in job_ids:
        await clear_arq_job_keys(redis, job_id)
        await redis.zrem(ARQ_QUEUE_NAME, job_id)


async def delete_knowledge_base(
    session: AsyncSession,
    kb_id: uuid.UUID,
    vector_store: QdrantVectorStore,
    *,
    settings: Settings,
    redis: ArqRedis | None = None,
) -> None:
    """
    删除知识库及其全部关联资源：DB 行、Qdrant collection、磁盘 raw/parsed/preview_cache、ARQ 任务。
    """
    kb = await get_knowledge_base(session, kb_id)
    system_config = await load_system_config(session)
    layout = resolve_storage_layout(system_config, settings)
    document_ids = list(
        await session.scalars(select(Document.id).where(Document.knowledge_base_id == kb_id))
    )

    if redis is not None:
        await _cancel_kb_arq_jobs(redis, kb_id, document_ids)

    await vector_store.delete_collection(kb.qdrant_collection)
    await vector_store.delete_collection(_staging_collection_name(kb_id))

    for doc_id in document_ids:
        invalidate_preview_cache(layout, doc_id)
    _remove_directory_tree(layout.raw_root / str(kb_id))
    _remove_directory_tree(layout.parsed_root / str(kb_id))

    await session.execute(delete(Chunk).where(Chunk.knowledge_base_id == kb_id))
    await session.execute(delete(IndexTask).where(IndexTask.knowledge_base_id == kb_id))
    await session.execute(delete(Document).where(Document.knowledge_base_id == kb_id))
    await session.execute(delete(ApiKey).where(ApiKey.knowledge_base_id == kb_id))
    await session.delete(kb)
    await session.commit()
