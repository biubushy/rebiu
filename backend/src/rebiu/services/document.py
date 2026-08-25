# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""文档上传、列表、重试、删除、更新。"""

import hashlib
import uuid
from pathlib import PurePosixPath

from arq.connections import ArqRedis
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.db.models import Chunk, Document, KnowledgeBase, SystemConfig
from rebiu.db.models.enums import DocumentStatus, KnowledgeBaseStatus
from rebiu.providers.storage.local_fs import LocalFsStorage
from rebiu.providers.vector.qdrant import QdrantVectorStore
from rebiu.schemas.document import DocumentUpdate, SkippedUpload
from rebiu.services.document_pipeline import PipelineStep, prepare_document_retry
from rebiu.services.indexing import enqueue_document_index
from rebiu.services.path_utils import PathValidationError, join_path, normalize_path
from rebiu.services.preview_cache import invalidate as invalidate_preview_cache
from rebiu.services.upload_types import (
    FOLDER_PLACEHOLDER_FILENAMES,
    is_folder_placeholder_filename,
    is_indexable_filename,
    resolve_mime_type,
    upload_allowed,
)

RETRYABLE_STATUSES = frozenset(
    {
        DocumentStatus.FAILED,
        DocumentStatus.PENDING,
        DocumentStatus.PARSING,
        DocumentStatus.CHUNKING,
        DocumentStatus.EMBEDDING,
    }
)

STEP_LABELS = {
    PipelineStep.PARSE: "解析",
    PipelineStep.CHUNK: "切片",
    PipelineStep.EMBED: "向量化",
}


def _hash_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _countable_document_clause(kb_id: uuid.UUID):
    """排除目录占位 .keep / .gitkeep，与 browse 聚合一致。"""
    return (
        Document.knowledge_base_id == kb_id,
        Document.filename.not_in(tuple(FOLDER_PLACEHOLDER_FILENAMES)),
    )


async def refresh_kb_document_counts(session: AsyncSession, kb: KnowledgeBase) -> None:
    """按库内实际文档行重算 denormalized 计数，避免删除/批量操作后列表残留。"""
    kb.document_count = int(
        await session.scalar(
            select(func.count()).select_from(Document).where(*_countable_document_clause(kb.id))
        )
        or 0
    )
    kb.ready_document_count = int(
        await session.scalar(
            select(func.count())
            .select_from(Document)
            .where(
                *_countable_document_clause(kb.id),
                Document.status == DocumentStatus.READY,
            )
        )
        or 0
    )


def relative_path_for_upload(prefix: str, file_key: str, *, flatten: bool) -> str:
    """计算入库 relative_path；file_key 可为 multipart 中的 webkit 相对路径。"""
    key = file_key.replace("\\", "/").lstrip("/")
    if not key:
        raise PathValidationError("empty file path")
    norm_prefix = normalize_path(prefix) if prefix.strip() else ""
    if flatten:
        leaf = PurePosixPath(key).name
        if not leaf:
            raise PathValidationError("empty file name")
        return join_path(norm_prefix, leaf) if norm_prefix else normalize_path(leaf)
    return join_path(norm_prefix, key) if norm_prefix else normalize_path(key)


def _mime_allowed(filename: str, mime: str, supported: list) -> bool:
    return upload_allowed(filename, supported)


async def list_documents(
    session: AsyncSession,
    kb_id: uuid.UUID,
    *,
    status: DocumentStatus | None = None,
    path_prefix: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[Document], int]:
    from rebiu.services.path_utils import PathValidationError, normalize_path

    query = select(Document).where(Document.knowledge_base_id == kb_id)
    if status is not None:
        query = query.where(Document.status == status)
    if path_prefix is not None and path_prefix.strip():
        try:
            prefix = normalize_path(path_prefix)
        except PathValidationError as exc:
            raise AppError(ErrorCode.VALIDATION_ERROR, str(exc), status_code=400) from exc
        if prefix:
            query = query.where(
                or_(
                    Document.relative_path == prefix,
                    Document.relative_path.startswith(prefix + "/"),
                )
            )
    total = await session.scalar(
        select(func.count()).select_from(query.subquery())
    ) or 0
    offset = max(page - 1, 0) * page_size
    items = list(
        (
            await session.scalars(
                query.order_by(Document.created_at.desc()).offset(offset).limit(page_size)
            )
        ).all()
    )
    return items, int(total)


async def get_document(session: AsyncSession, kb_id: uuid.UUID, doc_id: uuid.UUID) -> Document:
    doc = await session.scalar(
        select(Document).where(
            Document.id == doc_id,
            Document.knowledge_base_id == kb_id,
        )
    )
    if doc is None:
        raise AppError(ErrorCode.NOT_FOUND, "Document not found", status_code=404)
    return doc


async def upload_documents(
    session: AsyncSession,
    kb: KnowledgeBase,
    system_config: SystemConfig,
    storage: LocalFsStorage,
    files: list[tuple[str, str, bytes]],
    *,
    relative_path_prefix: str = "",
    flatten: bool = False,
) -> tuple[list[Document], list[SkippedUpload]]:
    accepted: list[Document] = []
    skipped: list[SkippedUpload] = []
    prefix = relative_path_prefix.strip()

    for file_key, mime, data in files:
        try:
            rel_path = relative_path_for_upload(prefix, file_key, flatten=flatten)
        except PathValidationError as exc:
            skipped.append(SkippedUpload(path=file_key, reason="invalid_path"))
            continue

        leaf_name = PurePosixPath(rel_path).name
        normalized_mime = resolve_mime_type(leaf_name, mime)
        if not _mime_allowed(leaf_name, normalized_mime, system_config.supported_mime_types):
            skipped.append(SkippedUpload(path=rel_path, reason="unsupported_type"))
            continue

        content_hash = _hash_bytes(data)
        existing = await session.scalar(
            select(Document).where(
                Document.knowledge_base_id == kb.id,
                Document.relative_path == rel_path,
                Document.content_hash == content_hash,
            )
        )
        if existing is not None:
            skipped.append(SkippedUpload(path=rel_path, reason="duplicate"))
            continue

        doc_id = uuid.uuid4()
        await storage.write_raw(str(kb.id), str(doc_id), leaf_name, data)
        doc = Document(
            id=doc_id,
            knowledge_base_id=kb.id,
            relative_path=rel_path,
            filename=leaf_name,
            content_hash=content_hash,
            mime_type=normalized_mime,
            file_size_bytes=len(data),
            status=(
                DocumentStatus.READY
                if is_folder_placeholder_filename(leaf_name)
                else DocumentStatus.PENDING
            ),
        )
        session.add(doc)
        accepted.append(doc)
        if not is_folder_placeholder_filename(leaf_name):
            kb.document_count += 1

    if accepted and kb.status == KnowledgeBaseStatus.EMPTY:
        kb.status = KnowledgeBaseStatus.READY

    await session.commit()
    for doc in accepted:
        await session.refresh(doc)
    return accepted, skipped


async def update_document(
    session: AsyncSession,
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    payload: DocumentUpdate,
) -> Document:
    doc = await get_document(session, kb_id, doc_id)
    if doc.status in (DocumentStatus.PARSING, DocumentStatus.CHUNKING, DocumentStatus.EMBEDDING):
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "处理中的文档暂不可编辑元数据",
            status_code=409,
        )
    if payload.relative_path is not None:
        doc.relative_path = payload.relative_path.strip()
    if payload.filename is not None:
        doc.filename = payload.filename.strip()
    await session.commit()
    await session.refresh(doc)
    return doc


async def retry_document(
    session: AsyncSession,
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    *,
    from_scratch: bool = False,
) -> tuple[Document, PipelineStep]:
    doc = await get_document(session, kb_id, doc_id)
    if doc.status not in RETRYABLE_STATUSES:
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "当前状态不支持断点续跑，请使用 reindex",
            status_code=400,
        )
    step = await prepare_document_retry(session, doc, from_scratch=from_scratch)
    return doc, step


def _purge_document_derived_files(
    storage: LocalFsStorage,
    kb_id: uuid.UUID,
    doc: Document,
) -> None:
    """删除解析/预览等衍生磁盘产物，保留 raw 原文目录。"""
    parsed_dir = storage.layout.parsed_root / str(kb_id) / str(doc.id)
    if parsed_dir.exists():
        for child in parsed_dir.rglob("*"):
            if child.is_file():
                child.unlink()
    invalidate_preview_cache(storage.layout, doc.id)


async def reindex_document(
    session: AsyncSession,
    kb: KnowledgeBase,
    doc_id: uuid.UUID,
    vector_store: QdrantVectorStore,
    storage: LocalFsStorage,
) -> tuple[Document, PipelineStep]:
    """就绪文档从零重新索引：清向量/分块/解析产物，保留 raw，从解析阶段重跑。"""
    doc = await get_document(session, kb.id, doc_id)
    if is_folder_placeholder_filename(doc.filename):
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "目录占位文件无需重新索引",
            status_code=400,
        )
    if doc.status != DocumentStatus.READY:
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "仅就绪文档可执行 reindex",
            status_code=400,
        )
    await vector_store.delete_by_document(kb.qdrant_collection, str(doc.id))
    _purge_document_derived_files(storage, kb.id, doc)
    kb.ready_document_count = max(kb.ready_document_count - 1, 0)
    doc.status = DocumentStatus.PENDING
    doc.error_message = None
    step = await prepare_document_retry(session, doc, from_scratch=True)
    return doc, step


async def replace_document_file(
    session: AsyncSession,
    kb: KnowledgeBase,
    doc_id: uuid.UUID,
    storage: LocalFsStorage,
    vector_store: QdrantVectorStore,
    *,
    filename: str,
    mime: str,
    data: bytes,
) -> Document:
    """替换文档原文并从头重新索引。"""
    doc = await get_document(session, kb.id, doc_id)
    if doc.status in (DocumentStatus.PARSING, DocumentStatus.CHUNKING, DocumentStatus.EMBEDDING):
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "处理中的文档不可替换",
            status_code=409,
        )

    if doc.status == DocumentStatus.READY:
        await vector_store.delete_by_document(kb.qdrant_collection, str(doc.id))
        kb.ready_document_count = max(kb.ready_document_count - 1, 0)

    await session.execute(Chunk.__table__.delete().where(Chunk.document_id == doc.id))
    raw_dir = storage.layout.raw_root / str(kb.id) / str(doc.id)
    parsed_dir = storage.layout.parsed_root / str(kb.id) / str(doc.id)
    for path in (raw_dir, parsed_dir):
        if path.exists():
            for child in path.rglob("*"):
                if child.is_file():
                    child.unlink()

    await storage.write_raw(str(kb.id), str(doc.id), filename, data)
    invalidate_preview_cache(storage.layout, doc.id)
    doc.filename = filename
    doc.mime_type = resolve_mime_type(filename, mime)
    doc.content_hash = _hash_bytes(data)
    doc.file_size_bytes = len(data)
    doc.parsed_path = None
    doc.fulltext_path = None
    if is_folder_placeholder_filename(filename):
        doc.status = DocumentStatus.READY
    else:
        doc.status = DocumentStatus.PENDING
    doc.error_message = None
    await session.commit()
    await session.refresh(doc)
    return doc


def retry_message(step: PipelineStep, *, from_scratch: bool = False) -> str:
    if from_scratch:
        return "已从头重新排队索引"
    return f"将从「{STEP_LABELS[step]}」阶段续跑，复用已成功产物"


async def enqueue_after_retry(redis: ArqRedis, doc: Document, step: PipelineStep) -> None:
    if is_folder_placeholder_filename(doc.filename):
        return
    await enqueue_document_index(redis, doc.id, step=step)


async def delete_document(
    session: AsyncSession,
    kb: KnowledgeBase,
    doc_id: uuid.UUID,
    storage: LocalFsStorage,
    vector_store: QdrantVectorStore,
) -> None:
    doc = await get_document(session, kb.id, doc_id)
    if doc.status in (DocumentStatus.PARSING, DocumentStatus.CHUNKING, DocumentStatus.EMBEDDING):
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "处理中的文档不可删除，请等待完成或失败后重试",
            status_code=409,
        )
    await vector_store.delete_by_document(kb.qdrant_collection, str(doc.id))
    invalidate_preview_cache(storage.layout, doc.id)
    raw_dir = storage.layout.raw_root / str(kb.id) / str(doc.id)
    parsed_dir = storage.layout.parsed_root / str(kb.id) / str(doc.id)
    for path in (raw_dir, parsed_dir):
        if path.exists():
            for child in path.rglob("*"):
                if child.is_file():
                    child.unlink()
    await session.delete(doc)
    await refresh_kb_document_counts(session, kb)
    await session.commit()
