# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
ARQ 索引任务：解析 → 切片 → 向量化，各阶段可独立续跑并复用已有产物。
"""

import asyncio
import uuid
from pathlib import Path

from arq.worker import Retry
from sqlalchemy import select

from rebiu.config import get_settings
from rebiu.db.models import Chunk, Document, KnowledgeBase, SystemConfig
from rebiu.db.models.enums import DocumentStatus, IndexTaskStatus, KnowledgeBaseStatus
from rebiu.db.session import get_session_factory, init_engine
from rebiu.providers.base import VectorPoint
from rebiu.services.chonkie_chunking import chunk_plain_text_file_content
from rebiu.services.chunking import chunk_content_list, write_fulltext
from rebiu.services.document_pipeline import (
    PipelineStep,
    document_embedding_failure_message,
    enqueue_pipeline_step,
)
from rebiu.services.indexing import update_kb_rebuild_index_task
from rebiu.services.embedding_queue import embedding_queue_slot
from rebiu.services.plain_text_parser import parse_plain_text_file
from rebiu.services.upload_types import (
    is_folder_placeholder_filename,
    is_plain_text_filename,
    requires_mineru,
)
from rebiu.services.providers_factory import (
    build_embedding_provider,
    build_mineru_parser,
    build_storage,
    build_vector_store,
    load_system_config,
    resolve_chunk_config,
)
from rebiu.services.env_fallback import resolve_embedding_config
from rebiu.services.config_values import resolve_embedding_batch_size


def _staging_collection_name(kb_id: uuid.UUID, active_collection: str) -> str:
    base = f"kb_{kb_id}"
    staging = f"{base}_new"
    return base if active_collection == staging else staging


def _find_content_list(parsed_dir: Path) -> Path | None:
    for name in ("content_list_v2.json", "content_list.json"):
        candidate = parsed_dir / name
        if candidate.exists():
            return candidate
    for path in parsed_dir.glob("*content_list*.json"):
        return path
    return None


def _ensure_db():
    settings = get_settings()
    try:
        get_session_factory()
    except RuntimeError:
        init_engine(settings.database_url)


async def _persist_chunks(
    session,
    doc: Document,
    kb: KnowledgeBase,
    drafts,
    *,
    fulltext_path: Path | None = None,
) -> None:
    if fulltext_path is not None:
        doc.fulltext_path = str(fulltext_path)
    await session.execute(Chunk.__table__.delete().where(Chunk.document_id == doc.id))
    for draft in drafts:
        session.add(
            Chunk(
                id=uuid.uuid4(),
                document_id=doc.id,
                knowledge_base_id=kb.id,
                sequence=draft.sequence,
                structure_path=draft.structure_path,
                char_start=draft.char_start,
                char_end=draft.char_end,
                block_type=draft.block_type,
                page_idx=draft.page_idx,
                text_preview=draft.text_preview,
            )
        )


async def _run_parse_step(
    session,
    doc: Document,
    kb: KnowledgeBase,
    system_config: SystemConfig,
    *,
    http,
    settings,
) -> None:
    """解析原始文件，写入 parsed_path；若已有有效产物则跳过。"""
    parsed_dir_path = Path(doc.parsed_path) if doc.parsed_path else None
    if parsed_dir_path and parsed_dir_path.is_dir():
        if is_plain_text_filename(doc.filename):
            fulltext = Path(doc.fulltext_path) if doc.fulltext_path else parsed_dir_path / "fulltext.txt"
            if fulltext.is_file():
                return
        elif _find_content_list(parsed_dir_path) is not None:
            return

    storage = build_storage(settings, system_config)
    raw_dir = storage.layout.raw_root / str(kb.id) / str(doc.id)
    raw_files = list(raw_dir.glob("*"))
    if not raw_files:
        raise RuntimeError("Raw file missing")

    raw_file = raw_files[0]
    parsed_dir = await storage.ensure_parsed_dir(str(kb.id), str(doc.id))
    chunk_size, chunk_overlap = resolve_chunk_config(system_config, kb.config_overrides)

    if is_plain_text_filename(raw_file.name):
        _content_list_path, fulltext_path, _chunk_result = parse_plain_text_file(
            raw_file,
            parsed_dir=parsed_dir,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            embedding_config=dict(resolve_embedding_config(system_config.embedding_config)),
        )
        doc.parsed_path = str(parsed_dir)
        doc.fulltext_path = str(fulltext_path)
    elif requires_mineru(raw_file.name):
        parser = build_mineru_parser(system_config, http)
        parsed = await parser.parse(raw_file, doc.mime_type, output_dir=parsed_dir)
        doc.parsed_path = str(parsed_dir)
        if parsed.content_list_path is None:
            raise RuntimeError("content_list not found in MinerU output")
    else:
        raise RuntimeError(f"Unsupported file type: {raw_file.name}")


async def _run_chunk_step(
    session,
    doc: Document,
    kb: KnowledgeBase,
    system_config: SystemConfig,
) -> None:
    """从 parsed 产物切片；若 DB 中已有 chunks 则跳过。"""
    existing = list(
        (
            await session.scalars(
                select(Chunk).where(Chunk.document_id == doc.id).order_by(Chunk.sequence.asc())
            )
        ).all()
    )
    if existing and doc.fulltext_path and Path(doc.fulltext_path).is_file():
        return

    if not doc.parsed_path:
        raise RuntimeError("Parsed output missing; cannot chunk")

    parsed_dir = Path(doc.parsed_path)
    chunk_size, chunk_overlap = resolve_chunk_config(system_config, kb.config_overrides)

    if is_plain_text_filename(doc.filename):
        fulltext_file = Path(doc.fulltext_path) if doc.fulltext_path else parsed_dir / "fulltext.txt"
        if not fulltext_file.is_file():
            raise RuntimeError("Fulltext missing for plain text document")
        text = fulltext_file.read_text(encoding="utf-8")
        result = chunk_plain_text_file_content(
            filename=doc.filename,
            text=text,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            embedding_config=dict(resolve_embedding_config(system_config.embedding_config)),
        )
        write_fulltext(fulltext_file, result.fulltext)
        await _persist_chunks(session, doc, kb, result.chunks, fulltext_path=fulltext_file)
        return

    content_list = _find_content_list(parsed_dir)
    if content_list is None:
        raise RuntimeError("content_list not found in parsed output")

    result = chunk_content_list(
        content_list,
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
    )
    fulltext_path = parsed_dir / "fulltext.txt"
    write_fulltext(fulltext_path, result.fulltext)
    await _persist_chunks(session, doc, kb, result.chunks, fulltext_path=fulltext_path)


async def _refresh_document_chunks(
    session,
    doc: Document,
    kb: KnowledgeBase,
    system_config: SystemConfig,
) -> list[Chunk]:
    await _run_chunk_step(session, doc, kb, system_config)
    await session.flush()
    return list(
        (
            await session.scalars(
                select(Chunk)
                .where(Chunk.document_id == doc.id)
                .order_by(Chunk.sequence.asc())
            )
        ).all()
    )


async def parse_document(ctx: dict, document_id: str) -> None:
    """阶段 1：解析；成功后入队切片。"""
    _ensure_db()
    session_factory = get_session_factory()
    settings = get_settings()
    http = ctx["http"]
    doc_uuid = uuid.UUID(document_id)

    async with session_factory() as session:
        doc = await session.get(Document, doc_uuid)
        if doc is None:
            return
        kb = await session.get(KnowledgeBase, doc.knowledge_base_id)
        system_config = await load_system_config(session)
        if kb is None:
            return

        if is_folder_placeholder_filename(doc.filename):
            doc.status = DocumentStatus.READY
            doc.error_message = None
            await session.commit()
            return

        doc.status = DocumentStatus.PARSING
        await session.commit()

        try:
            await _run_parse_step(session, doc, kb, system_config, http=http, settings=settings)
            doc.status = DocumentStatus.CHUNKING
            await session.commit()
        except Exception as exc:  # noqa: BLE001
            doc.status = DocumentStatus.FAILED
            doc.error_message = str(exc)
            await session.commit()
            return

    await enqueue_pipeline_step(ctx["redis"], doc_uuid, PipelineStep.CHUNK)


async def chunk_document(ctx: dict, document_id: str) -> None:
    """阶段 2：切片；成功后入队向量化。"""
    _ensure_db()
    session_factory = get_session_factory()
    doc_uuid = uuid.UUID(document_id)

    async with session_factory() as session:
        doc = await session.get(Document, doc_uuid)
        if doc is None:
            return
        kb = await session.get(KnowledgeBase, doc.knowledge_base_id)
        system_config = await load_system_config(session)
        if kb is None:
            return

        if is_folder_placeholder_filename(doc.filename):
            doc.status = DocumentStatus.READY
            doc.error_message = None
            await session.commit()
            return

        doc.status = DocumentStatus.CHUNKING
        await session.commit()

        try:
            await _run_chunk_step(session, doc, kb, system_config)
            doc.status = DocumentStatus.EMBEDDING
            await session.commit()
        except Exception as exc:  # noqa: BLE001
            doc.status = DocumentStatus.FAILED
            doc.error_message = str(exc)
            await session.commit()
            return

    await enqueue_pipeline_step(ctx["redis"], doc_uuid, PipelineStep.EMBED)


async def embed_document_chunks(ctx: dict, document_id: str) -> None:
    """阶段 3：向量化并 upsert Qdrant；受嵌入队列模式约束。"""
    _ensure_db()
    session_factory = get_session_factory()
    settings = get_settings()
    http = ctx["http"]
    qdrant_client = ctx["qdrant"]
    redis = ctx["redis"]
    doc_uuid = uuid.UUID(document_id)

    async with session_factory() as session:
        doc = await session.get(Document, doc_uuid)
        if doc is None:
            return
        kb = await session.get(KnowledgeBase, doc.knowledge_base_id)
        system_config = await load_system_config(session)
        if kb is None:
            doc.status = DocumentStatus.FAILED
            doc.error_message = "Knowledge base not found"
            await session.commit()
            return

        was_ready = doc.status == DocumentStatus.READY

        chunks = list(
            (
                await session.scalars(
                    select(Chunk)
                    .where(Chunk.document_id == doc.id)
                    .order_by(Chunk.sequence.asc())
                )
            ).all()
        )
        if not chunks:
            doc.status = DocumentStatus.FAILED
            doc.error_message = "No chunks to embed"
            await session.commit()
            return

        try:
            async with embedding_queue_slot(redis, system_config):
                doc.status = DocumentStatus.EMBEDDING
                await session.commit()

                embedder = build_embedding_provider(system_config, http)
                vector_store = build_vector_store(qdrant_client)
                fulltext = Path(doc.fulltext_path).read_text(encoding="utf-8") if doc.fulltext_path else ""
                texts = [fulltext[c.char_start : c.char_end] for c in chunks]
                vectors = await embedder.embed(texts, purpose="document")
                await vector_store.ensure_collection(kb.qdrant_collection, embedder.dimension)

                points = [
                    VectorPoint(
                        id=str(chunk.id),
                        vector=vector,
                        payload={
                            "chunk_id": str(chunk.id),
                            "document_id": str(doc.id),
                            "knowledge_base_id": str(kb.id),
                            "sequence": chunk.sequence,
                            "char_start": chunk.char_start,
                            "char_end": chunk.char_end,
                            "structure_path": chunk.structure_path,
                        },
                    )
                    for chunk, vector in zip(chunks, vectors, strict=True)
                ]
                await vector_store.upsert(kb.qdrant_collection, points)

                doc.status = DocumentStatus.READY
                doc.error_message = None
                if not was_ready and not is_folder_placeholder_filename(doc.filename):
                    kb.ready_document_count += 1
                kb.embedding_model_fingerprint = system_config.embedding_config.get("model")
                if kb.status == KnowledgeBaseStatus.EMPTY:
                    kb.status = KnowledgeBaseStatus.READY
                await session.commit()
        except Retry:
            raise
        except (asyncio.CancelledError, TimeoutError, asyncio.TimeoutError):
            doc.status = DocumentStatus.FAILED
            doc.error_message = "Embedding job cancelled or timed out"
            await session.commit()
            raise
        except Exception as exc:  # noqa: BLE001
            vendor = str((system_config.embedding_config or {}).get("vendor") or "unknown")
            doc.status = DocumentStatus.FAILED
            doc.error_message = document_embedding_failure_message(vendor, exc)
            await session.commit()


async def rebuild_knowledge_base(ctx: dict, kb_id: str) -> None:
    """Blue-Green 全量重建：新 collection → re-chunk/re-embed → 切换 → 删旧。"""
    _ensure_db()
    session_factory = get_session_factory()
    settings = get_settings()
    http = ctx["http"]
    qdrant_client = ctx["qdrant"]
    kb_uuid = uuid.UUID(kb_id)

    async with session_factory() as session:
        kb = await session.get(KnowledgeBase, kb_uuid)
        if kb is None:
            return
        if kb.status == KnowledgeBaseStatus.DISABLED:
            await update_kb_rebuild_index_task(
                session,
                kb_uuid,
                status=IndexTaskStatus.FAILED,
                error_message="Knowledge base disabled",
            )
            await session.commit()
            return
        await update_kb_rebuild_index_task(session, kb_uuid, status=IndexTaskStatus.RUNNING)
        await session.commit()

    async with session_factory() as session:
        kb = await session.get(KnowledgeBase, kb_uuid)
        if kb is None:
            return
        system_config = await load_system_config(session)
        old_collection = kb.qdrant_collection
        new_collection = _staging_collection_name(kb.id, old_collection)
        embedder = build_embedding_provider(system_config, http)
        vector_store = build_vector_store(qdrant_client)

        try:
            await vector_store.ensure_collection(new_collection, embedder.dimension)
            ready_docs = list(
                (
                    await session.scalars(
                        select(Document).where(
                            Document.knowledge_base_id == kb.id,
                            Document.status == DocumentStatus.READY,
                        )
                    )
                ).all()
            )

            for doc in ready_docs:
                chunks = await _refresh_document_chunks(session, doc, kb, system_config)
                if not chunks:
                    continue
                fulltext = (
                    Path(doc.fulltext_path).read_text(encoding="utf-8")
                    if doc.fulltext_path
                    else ""
                )
                texts = [fulltext[c.char_start : c.char_end] for c in chunks]
                vectors = await embedder.embed(texts, purpose="document")
                points = [
                    VectorPoint(
                        id=str(chunk.id),
                        vector=vector,
                        payload={
                            "chunk_id": str(chunk.id),
                            "document_id": str(doc.id),
                            "knowledge_base_id": str(kb.id),
                            "sequence": chunk.sequence,
                            "char_start": chunk.char_start,
                            "char_end": chunk.char_end,
                            "structure_path": chunk.structure_path,
                        },
                    )
                    for chunk, vector in zip(chunks, vectors, strict=True)
                ]
                await vector_store.upsert(new_collection, points)

            if old_collection != new_collection:
                await vector_store.delete_collection(old_collection)
            kb.qdrant_collection = new_collection
            kb.embedding_model_fingerprint = system_config.embedding_config.get("model")
            kb.status = (
                KnowledgeBaseStatus.READY
                if kb.ready_document_count > 0
                else KnowledgeBaseStatus.EMPTY
            )
            await update_kb_rebuild_index_task(
                session,
                kb_uuid,
                status=IndexTaskStatus.COMPLETED,
                progress_pct=100,
            )
            await session.commit()
        except Exception as exc:
            if new_collection != old_collection:
                await vector_store.delete_collection(new_collection)
            kb.status = (
                KnowledgeBaseStatus.READY
                if kb.ready_document_count > 0
                else KnowledgeBaseStatus.EMPTY
            )
            vendor = str((system_config.embedding_config or {}).get("vendor") or "unknown")
            await update_kb_rebuild_index_task(
                session,
                kb_uuid,
                status=IndexTaskStatus.FAILED,
                error_message=document_embedding_failure_message(vendor, exc),
            )
            await session.commit()
            raise


async def migrate_document_paths(
    ctx: dict,
    kb_id: str,
    source_prefix: str,
    target_prefix: str,
    job_id: str,
) -> None:
    """ARQ：批量更新 relative_path 前缀。"""
    import json

    from rebiu.services.document_path_ops import (
        PATH_MIGRATE_REDIS_PREFIX,
        _apply_prefix_move,
        _documents_under_prefix,
        preflight_move_prefix,
    )

    _ensure_db()
    redis = ctx["redis"]
    key = f"{PATH_MIGRATE_REDIS_PREFIX}{job_id}"
    kb_uuid = uuid.UUID(kb_id)

    async def _update_progress(**fields: object) -> None:
        raw = await redis.get(key)
        data = json.loads(raw.decode() if isinstance(raw, bytes) else raw) if raw else {}
        data.update(fields)
        await redis.set(key, json.dumps(data), ex=86400)

    await _update_progress(status="running")
    session_factory = get_session_factory()
    documents: list[Document] = []
    try:
        async with session_factory() as session:
            documents = await _documents_under_prefix(session, kb_uuid, source_prefix)
            await preflight_move_prefix(session, kb_uuid, source_prefix, target_prefix, documents)
            await _apply_prefix_move(session, documents, source_prefix, target_prefix)
        await _update_progress(status="completed", processed=len(documents), error_message=None)
    except Exception as exc:
        await _update_progress(status="failed", error_message=str(exc))
        raise
