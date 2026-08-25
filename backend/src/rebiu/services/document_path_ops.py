# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""文档虚拟路径移动、前缀迁移与按前缀删除。"""

import json
import uuid
from pathlib import PurePosixPath

from arq.connections import ArqRedis
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.db.models import Document, KnowledgeBase
from rebiu.db.models.enums import DocumentStatus
from rebiu.services.document import delete_document, get_document
from rebiu.services.path_utils import PathValidationError, join_path, normalize_path, replace_prefix
from rebiu.services.providers_factory import build_storage, build_vector_store

SYNC_MOVE_THRESHOLD = 20
PROCESSING_STATUSES = frozenset(
    {
        DocumentStatus.PARSING,
        DocumentStatus.CHUNKING,
        DocumentStatus.EMBEDDING,
    }
)
PATH_MIGRATE_REDIS_PREFIX = "rebiu:path_migrate:"


def _prefix_match(prefix: str):
    normalized = normalize_path(prefix)
    return or_(
        Document.relative_path == normalized,
        Document.relative_path.startswith(normalized + "/"),
    )


def target_path_for_prefix_move(relative_path: str, source_prefix: str, target_prefix: str) -> str:
    source = normalize_path(source_prefix)
    target = normalize_path(target_prefix)
    if relative_path == source:
        return target
    return replace_prefix(relative_path, source, target)


async def _documents_under_prefix(
    session: AsyncSession,
    kb_id: uuid.UUID,
    prefix: str,
) -> list[Document]:
    return list(
        (
            await session.scalars(
                select(Document).where(
                    Document.knowledge_base_id == kb_id,
                    _prefix_match(prefix),
                )
            )
        ).all()
    )


def _ensure_not_processing(doc: Document) -> None:
    if doc.status in PROCESSING_STATUSES:
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "处理中的文档不可移动或删除",
            status_code=409,
        )


async def preflight_move_prefix(
    session: AsyncSession,
    kb_id: uuid.UUID,
    source_prefix: str,
    target_prefix: str,
    documents: list[Document],
) -> None:
    """预检 path+hash 冲突；整批拒绝。"""
    conflicts: list[dict[str, str]] = []
    planned_keys: dict[tuple[str, str], uuid.UUID] = {}

    for doc in documents:
        try:
            new_path = target_path_for_prefix_move(doc.relative_path, source_prefix, target_prefix)
        except PathValidationError as exc:
            raise AppError(ErrorCode.VALIDATION_ERROR, str(exc), status_code=400) from exc

        key = (new_path, doc.content_hash)
        if key in planned_keys and planned_keys[key] != doc.id:
            conflicts.append(
                {
                    "relative_path": new_path,
                    "reason": "batch_duplicate_target",
                }
            )
        planned_keys[key] = doc.id

        existing = await session.scalar(
            select(Document).where(
                Document.knowledge_base_id == kb_id,
                Document.relative_path == new_path,
                Document.content_hash == doc.content_hash,
                Document.id != doc.id,
            )
        )
        if existing is not None:
            conflicts.append(
                {
                    "relative_path": new_path,
                    "reason": "unique_constraint",
                    "document_id": str(existing.id),
                }
            )

    if conflicts:
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "路径迁移预检失败，存在冲突",
            status_code=409,
            details={"conflicts": conflicts},
        )


async def move_document_path(
    session: AsyncSession,
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    *,
    relative_path: str,
    filename: str | None = None,
) -> Document:
    try:
        new_path = normalize_path(relative_path)
    except PathValidationError as exc:
        raise AppError(ErrorCode.VALIDATION_ERROR, str(exc), status_code=400) from exc

    doc = await get_document(session, kb_id, doc_id)
    _ensure_not_processing(doc)

    new_filename = filename.strip() if filename and filename.strip() else PurePosixPath(new_path).name

    conflict = await session.scalar(
        select(Document).where(
            Document.knowledge_base_id == kb_id,
            Document.relative_path == new_path,
            Document.content_hash == doc.content_hash,
            Document.id != doc.id,
        )
    )
    if conflict is not None:
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "目标路径与内容哈希冲突",
            status_code=409,
        )

    doc.relative_path = new_path
    doc.filename = new_filename
    await session.commit()
    await session.refresh(doc)
    return doc


async def _apply_prefix_move(session: AsyncSession, documents: list[Document], source: str, target: str) -> None:
    for doc in documents:
        doc.relative_path = target_path_for_prefix_move(doc.relative_path, source, target)
        doc.filename = PurePosixPath(doc.relative_path).name
    await session.commit()


async def move_prefix(
    session: AsyncSession,
    kb: KnowledgeBase,
    redis: ArqRedis,
    *,
    source_prefix: str,
    target_prefix: str,
) -> dict:
    try:
        source = normalize_path(source_prefix)
        target = normalize_path(target_prefix)
    except PathValidationError as exc:
        raise AppError(ErrorCode.VALIDATION_ERROR, str(exc), status_code=400) from exc

    if not source:
        raise AppError(ErrorCode.VALIDATION_ERROR, "source_prefix must not be empty", status_code=400)

    documents = await _documents_under_prefix(session, kb.id, source)
    if not documents:
        return {"mode": "sync", "updated_count": 0, "documents": []}

    for doc in documents:
        _ensure_not_processing(doc)

    await preflight_move_prefix(session, kb.id, source, target, documents)

    if len(documents) <= SYNC_MOVE_THRESHOLD:
        await _apply_prefix_move(session, documents, source, target)
        return {
            "mode": "sync",
            "updated_count": len(documents),
            "documents": [str(doc.id) for doc in documents],
        }

    job_id = f"migrate:{kb.id}:{uuid.uuid4()}"
    payload = {
        "job_id": job_id,
        "status": "queued",
        "processed": 0,
        "total": len(documents),
        "error_message": None,
        "knowledge_base_id": str(kb.id),
        "source_prefix": source,
        "target_prefix": target,
    }
    await redis.set(f"{PATH_MIGRATE_REDIS_PREFIX}{job_id}", json.dumps(payload), ex=86400)
    await redis.enqueue_job(
        "migrate_document_paths",
        str(kb.id),
        source,
        target,
        job_id,
        _job_id=job_id,
    )
    return {"mode": "async", "job_id": job_id, "total": len(documents)}


async def get_path_migration_job(redis: ArqRedis, job_id: str) -> dict | None:
    raw = await redis.get(f"{PATH_MIGRATE_REDIS_PREFIX}{job_id}")
    if raw is None:
        return None
    if isinstance(raw, bytes):
        raw = raw.decode()
    return json.loads(raw)


async def delete_documents_by_prefix(
    session: AsyncSession,
    kb: KnowledgeBase,
    storage,
    vector_store,
    *,
    prefix: str,
    confirm: bool,
) -> dict:
    if not confirm:
        raise AppError(ErrorCode.VALIDATION_ERROR, "confirm=true required", status_code=400)
    try:
        normalized = normalize_path(prefix)
    except PathValidationError as exc:
        raise AppError(ErrorCode.VALIDATION_ERROR, str(exc), status_code=400) from exc

    documents = await _documents_under_prefix(session, kb.id, normalized)
    for doc in documents:
        if doc.status in PROCESSING_STATUSES:
            raise AppError(
                ErrorCode.VALIDATION_ERROR,
                "前缀下存在处理中的文档，无法删除",
                status_code=409,
            )

    deleted_ids: list[str] = []
    for doc in list(documents):
        await delete_document(session, kb, doc.id, storage, vector_store)
        deleted_ids.append(str(doc.id))

    return {"deleted_count": len(deleted_ids), "deleted_ids": deleted_ids}


async def rename_folder_prefix(
    session: AsyncSession,
    kb: KnowledgeBase,
    redis: ArqRedis,
    *,
    folder_path: str,
    new_name: str,
) -> dict:
    """文件夹重命名 = 前缀迁移到同级新段名。"""
    folder = normalize_path(folder_path)
    segment = new_name.strip()
    if not segment or "/" in segment or segment in (".", ".."):
        raise AppError(ErrorCode.VALIDATION_ERROR, "invalid folder name", status_code=400)
    name = normalize_path(segment)
    parent = folder.rsplit("/", 1)[0] if "/" in folder else ""
    target = join_path(parent, name)
    return await move_prefix(
        session,
        kb,
        redis,
        source_prefix=folder,
        target_prefix=target,
    )
