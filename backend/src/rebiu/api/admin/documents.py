# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Admin 文档路由。"""

import uuid

from fastapi import APIRouter, Depends, File, Form, Query, Request, UploadFile, status
from fastapi.responses import JSONResponse, Response
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.api.deps import get_app_settings, get_current_admin, get_db, get_qdrant, get_redis, ensure_admin_write_allowed
from rebiu.config import Settings
from rebiu.db.models import SystemConfig
from rebiu.db.models.enums import DocumentStatus
from rebiu.providers.storage.local_fs import LocalFsStorage
from rebiu.schemas.browse import BrowseOut, SearchItemOut, SearchOut
from rebiu.schemas.document_query import DocumentQueryRequest, DocumentQueryResponse
from rebiu.schemas.document import (
    DeleteByPrefixOut,
    DocumentListOut,
    DocumentOut,
    DocumentRetryOut,
    DocumentUpdate,
    MoveDocumentRequest,
    MovePrefixRequest,
    MovePrefixSyncResponse,
    PathMigrationJobOut,
    UploadResponse,
)
from rebiu.schemas.preview import ParsedTextOut, PreviewMetaOut
from rebiu.services.document_browse import browse as browse_kb_documents
from rebiu.services.document_query import query_documents
from rebiu.services.document import (
    delete_document,
    enqueue_after_retry,
    get_document,
    list_documents,
    reindex_document,
    replace_document_file,
    retry_document,
    retry_message,
    update_document,
    upload_documents,
)
from rebiu.services.document_path_ops import (
    delete_documents_by_prefix,
    get_path_migration_job,
    move_document_path,
    move_prefix,
)
from rebiu.services.document_download import (
    build_document_file_response,
    build_inline_pdf_response,
)
from rebiu.services.indexing import enqueue_document_index
from rebiu.services.knowledge_base import get_knowledge_base
from rebiu.services.parsed_text_preview import get_parsed_text_preview
from rebiu.services.preview_meta import build_preview_meta
from rebiu.services.preview_pdf import get_or_create_legacy_preview_pdf
from rebiu.services.providers_factory import build_storage, build_vector_store, load_system_config
from rebiu.services.demo_mode import demo_upload_response, is_demo_mode_enabled
from rebiu.services.upload_types import is_indexable_filename, resolve_mime_type

router = APIRouter(prefix="/admin/knowledge-bases/{kb_id}/documents", tags=["admin-v1"])


async def _load_storage(
    db: AsyncSession,
    settings: Settings,
) -> tuple[LocalFsStorage, SystemConfig]:
    system_config = await load_system_config(db)
    return build_storage(settings, system_config), system_config


async def _read_uploads(files: list[UploadFile]) -> list[tuple[str, str, bytes]]:
    payload: list[tuple[str, str, bytes]] = []
    for upload in files:
        data = await upload.read()
        filename = upload.filename or "unnamed"
        mime = resolve_mime_type(filename, upload.content_type)
        payload.append((filename, mime, data))
    return payload


@router.get("", response_model=DocumentListOut)
async def list_docs(
    kb_id: uuid.UUID,
    doc_status: DocumentStatus | None = Query(default=None, alias="status"),
    path_prefix: str | None = Query(default=None, description="relative_path 前缀（含子目录）"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=500, ge=1, le=1000),
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
) -> DocumentListOut:
    items, total = await list_documents(
        db,
        kb_id,
        status=doc_status,
        path_prefix=path_prefix,
        page=page,
        page_size=page_size,
    )
    return DocumentListOut(
        items=[DocumentOut.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/browse", response_model=BrowseOut)
async def browse_docs(
    kb_id: uuid.UUID,
    path: str = Query(default="", description="当前逻辑目录；空为根"),
    page: int = Query(default=1, ge=1),
    page_size: int | None = Query(default=None, ge=1, le=100),
    sort: str = Query(default="filename", pattern="^(filename|updated_at|file_size_bytes)$"),
    sort_order: str = Query(default="asc", pattern="^(asc|desc)$"),
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
) -> BrowseOut:
    kb = await get_knowledge_base(db, kb_id)
    return await browse_kb_documents(
        db,
        kb,
        path=path,
        page=page,
        page_size=page_size,
        sort=sort,
        sort_order=sort_order,
    )


@router.get("/search", response_model=SearchOut)
async def search_docs(
    request: Request,
    kb_id: uuid.UUID,
    q: str = Query(..., min_length=1),
    path_prefix: str = Query(default=""),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    qdrant=Depends(get_qdrant),
    settings: Settings = Depends(get_app_settings),
    _admin=Depends(get_current_admin),
) -> SearchOut:
    kb = await get_knowledge_base(db, kb_id)
    body = DocumentQueryRequest(
        q=q,
        path_prefix=path_prefix or None,
        limit_to_subtree=bool(path_prefix.strip()),
        page=page,
        page_size=page_size,
    )
    result = await query_documents(
        db,
        kb,
        body,
        http_client=request.app.state.http,
        qdrant_client=qdrant,
        settings=settings,
    )
    return SearchOut(
        items=[
            SearchItemOut(
                id=item.id,
                filename=item.filename,
                relative_path=item.relative_path,
                status=item.status,
                mime_type=item.mime_type,
                file_size_bytes=item.file_size_bytes,
            )
            for item in result.items
        ],
        total=result.total,
        page=result.page,
        page_size=result.page_size,
    )


@router.post("/query", response_model=DocumentQueryResponse)
async def query_docs(
    kb_id: uuid.UUID,
    body: DocumentQueryRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    qdrant=Depends(get_qdrant),
    settings: Settings = Depends(get_app_settings),
    _admin=Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> DocumentQueryResponse:
    kb = await get_knowledge_base(db, kb_id)
    return await query_documents(
        db,
        kb,
        body,
        http_client=request.app.state.http,
        qdrant_client=qdrant,
        settings=settings,
    )


@router.post("/upload", response_model=UploadResponse, status_code=status.HTTP_202_ACCEPTED)
async def upload_docs(
    kb_id: uuid.UUID,
    files: list[UploadFile] = File(...),
    relative_path: str = Form(default=""),
    flatten: bool = Form(default=False),
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    settings: Settings = Depends(get_app_settings),
    _admin=Depends(get_current_admin),
) -> UploadResponse:
    system_config = await load_system_config(db)
    if is_demo_mode_enabled(system_config):
        return demo_upload_response()
    kb = await get_knowledge_base(db, kb_id)
    storage, system_config = await _load_storage(db, settings)
    accepted, skipped = await upload_documents(
        db,
        kb,
        system_config,
        storage,
        await _read_uploads(files),
        relative_path_prefix=relative_path,
        flatten=flatten,
    )
    for doc in accepted:
        if is_indexable_filename(doc.filename):
            await enqueue_document_index(redis, doc.id)
    return UploadResponse(
        accepted=len(accepted),
        skipped=len(skipped),
        skipped_reasons=skipped,
        documents=[DocumentOut.model_validate(doc) for doc in accepted],
    )


@router.post("/move-prefix")
async def move_prefix_docs(
    kb_id: uuid.UUID,
    payload: MovePrefixRequest,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    _admin=Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
):
    kb = await get_knowledge_base(db, kb_id)
    result = await move_prefix(
        db,
        kb,
        redis,
        source_prefix=payload.source_prefix,
        target_prefix=payload.target_prefix,
    )
    if result["mode"] == "async":
        return JSONResponse(status_code=status.HTTP_202_ACCEPTED, content=result)
    return MovePrefixSyncResponse(**result)


@router.get("/move-prefix/{job_id:path}", response_model=PathMigrationJobOut)
async def move_prefix_job_status(
    kb_id: uuid.UUID,
    job_id: str,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    _admin=Depends(get_current_admin),
) -> PathMigrationJobOut:
    await get_knowledge_base(db, kb_id)
    payload = await get_path_migration_job(redis, job_id)
    if payload is None:
        from rebiu.core.exceptions import AppError, ErrorCode

        raise AppError(ErrorCode.NOT_FOUND, "Job not found", status_code=404)
    return PathMigrationJobOut(
        job_id=payload.get("job_id", job_id),
        status=payload.get("status", "unknown"),
        processed=int(payload.get("processed", 0)),
        total=int(payload.get("total", 0)),
        error_message=payload.get("error_message"),
    )


@router.delete("/by-prefix", response_model=DeleteByPrefixOut)
async def delete_by_prefix(
    kb_id: uuid.UUID,
    prefix: str = Query(..., min_length=1),
    confirm: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
    qdrant=Depends(get_qdrant),
    settings: Settings = Depends(get_app_settings),
    _admin=Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> DeleteByPrefixOut:
    kb = await get_knowledge_base(db, kb_id)
    storage, _ = await _load_storage(db, settings)
    result = await delete_documents_by_prefix(
        db,
        kb,
        storage,
        build_vector_store(qdrant),
        prefix=prefix,
        confirm=confirm,
    )
    return DeleteByPrefixOut(**result)


@router.get("/{doc_id}", response_model=DocumentOut)
async def get_doc(
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
) -> DocumentOut:
    doc = await get_document(db, kb_id, doc_id)
    return DocumentOut.model_validate(doc)


@router.get("/{doc_id}/download")
async def download_doc(
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
    _admin=Depends(get_current_admin),
) -> Response:
    doc = await get_document(db, kb_id, doc_id)
    storage, _ = await _load_storage(db, settings)
    return build_document_file_response(storage, doc)


@router.get("/{doc_id}/preview-meta", response_model=PreviewMetaOut)
async def preview_meta_doc(
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
    _admin=Depends(get_current_admin),
) -> PreviewMetaOut:
    doc = await get_document(db, kb_id, doc_id)
    storage, system_config = await _load_storage(db, settings)
    return await build_preview_meta(storage, kb_id, doc, system_config=system_config)


@router.get("/{doc_id}/preview-pdf")
async def preview_pdf_doc(
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
    _admin=Depends(get_current_admin),
) -> Response:
    doc = await get_document(db, kb_id, doc_id)
    storage, system_config = await _load_storage(db, settings)
    preview_cfg = getattr(system_config, "preview_config", None) or {}
    pdf_path = await get_or_create_legacy_preview_pdf(
        storage,
        kb_id,
        doc,
        preview_config=preview_cfg,
    )
    inline_name = f"{doc.filename.rsplit('.', 1)[0]}.pdf"
    return build_inline_pdf_response(pdf_path, inline_name)


@router.get("/{doc_id}/parsed-text", response_model=ParsedTextOut)
async def parsed_text_doc(
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
) -> ParsedTextOut:
    doc = await get_document(db, kb_id, doc_id)
    system_config = await load_system_config(db)
    return await get_parsed_text_preview(doc, system_config)


@router.patch("/{doc_id}", response_model=DocumentOut)
async def patch_doc(
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    payload: DocumentUpdate,
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> DocumentOut:
    doc = await update_document(db, kb_id, doc_id, payload)
    return DocumentOut.model_validate(doc)


@router.post("/{doc_id}/move", response_model=DocumentOut)
async def move_doc(
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    payload: MoveDocumentRequest,
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> DocumentOut:
    doc = await move_document_path(
        db,
        kb_id,
        doc_id,
        relative_path=payload.relative_path,
        filename=payload.filename,
    )
    return DocumentOut.model_validate(doc)


@router.post("/{doc_id}/retry", response_model=DocumentRetryOut)
async def retry_doc(
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    from_scratch: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    _admin=Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> DocumentRetryOut:
    doc, step = await retry_document(db, kb_id, doc_id, from_scratch=from_scratch)
    await enqueue_after_retry(redis, doc, step)
    return DocumentRetryOut(
        document=DocumentOut.model_validate(doc),
        resume_step=step.value,
        message=retry_message(step, from_scratch=from_scratch),
    )


@router.post("/{doc_id}/reindex", response_model=DocumentRetryOut)
async def reindex_doc(
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    qdrant=Depends(get_qdrant),
    settings: Settings = Depends(get_app_settings),
    _admin=Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> DocumentRetryOut:
    kb = await get_knowledge_base(db, kb_id)
    storage, _ = await _load_storage(db, settings)
    doc, step = await reindex_document(
        db, kb, doc_id, build_vector_store(qdrant), storage
    )
    await enqueue_after_retry(redis, doc, step)
    return DocumentRetryOut(
        document=DocumentOut.model_validate(doc),
        resume_step=step.value,
        message=retry_message(step, from_scratch=True),
    )


@router.post("/{doc_id}/replace", response_model=DocumentOut)
async def replace_doc(
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    settings: Settings = Depends(get_app_settings),
    qdrant=Depends(get_qdrant),
    _admin=Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> DocumentOut:
    kb = await get_knowledge_base(db, kb_id)
    storage, _ = await _load_storage(db, settings)
    data = await file.read()
    filename = file.filename or "unnamed"
    mime = resolve_mime_type(filename, file.content_type)
    doc = await replace_document_file(
        db,
        kb,
        doc_id,
        storage,
        build_vector_store(qdrant),
        filename=filename,
        mime=mime,
        data=data,
    )
    if is_indexable_filename(doc.filename):
        await enqueue_document_index(redis, doc.id)
    return DocumentOut.model_validate(doc)


@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_doc(
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    qdrant=Depends(get_qdrant),
    settings: Settings = Depends(get_app_settings),
    _admin=Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> None:
    kb = await get_knowledge_base(db, kb_id)
    storage, _ = await _load_storage(db, settings)
    await delete_document(
        db,
        kb,
        doc_id,
        storage,
        build_vector_store(qdrant),
    )
