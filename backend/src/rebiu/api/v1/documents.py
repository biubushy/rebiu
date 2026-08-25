# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""v1 文档下载与列举：API Key 鉴权，仅允许访问 Key 绑定知识库内的文档。"""

import uuid

from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.api.deps import get_app_settings, get_db
from rebiu.api.v1.deps import ApiKeyContext, enforce_rate_limit, get_api_key_context
from rebiu.config import Settings
from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.db.models.enums import DocumentStatus, KnowledgeBaseStatus
from rebiu.schemas.v1_document import V1DocumentContentOut, V1DocumentListItem, V1DocumentListOut
from rebiu.services.document import get_document, list_documents
from rebiu.services.document_content import get_document_content
from rebiu.services.document_download import build_document_file_response
from rebiu.services.providers_factory import build_storage, load_system_config

router = APIRouter(prefix="/v1", tags=["retrieval-v1"])


def _apply_rate_limit_headers(request: Request, response: Response) -> None:
    if hasattr(request.state, "rate_limit_limit"):
        response.headers["X-RateLimit-Limit"] = str(request.state.rate_limit_limit)
        response.headers["X-RateLimit-Remaining"] = str(request.state.rate_limit_remaining)
        response.headers["X-RateLimit-Reset"] = str(request.state.rate_limit_reset)


def _doc_to_v1_item(doc) -> V1DocumentListItem:
    return V1DocumentListItem(
        document_id=doc.id,
        filename=doc.filename,
        relative_path=doc.relative_path,
        mime_type=doc.mime_type,
        file_size_bytes=doc.file_size_bytes,
        status=doc.status,
        created_at=doc.created_at,
        updated_at=doc.updated_at,
    )


@router.get("/documents", response_model=V1DocumentListOut)
async def list_v1_documents(
    request: Request,
    response: Response,
    path_prefix: str | None = Query(default=None, description="relative_path 前缀（含子目录）"),
    doc_status: DocumentStatus | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    ctx: ApiKeyContext = Depends(enforce_rate_limit),
    db: AsyncSession = Depends(get_db),
) -> V1DocumentListOut:
    kb = ctx.knowledge_base
    if kb.status == KnowledgeBaseStatus.DISABLED:
        raise AppError(ErrorCode.FORBIDDEN, "Knowledge base disabled", status_code=403)

    items, total = await list_documents(
        db,
        kb.id,
        status=doc_status,
        path_prefix=path_prefix,
        page=page,
        page_size=page_size,
    )
    _apply_rate_limit_headers(request, response)
    normalized_prefix: str | None = None
    if path_prefix is not None and path_prefix.strip():
        from rebiu.services.path_utils import normalize_path

        normalized_prefix = normalize_path(path_prefix)
    return V1DocumentListOut(
        items=[_doc_to_v1_item(doc) for doc in items],
        total=total,
        page=page,
        page_size=page_size,
        path_prefix=normalized_prefix,
    )


@router.get("/documents/{doc_id}/download")
async def download_document(
    doc_id: uuid.UUID,
    ctx: ApiKeyContext = Depends(get_api_key_context),
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
) -> Response:
    kb = ctx.knowledge_base
    if kb.status == KnowledgeBaseStatus.DISABLED:
        raise AppError(ErrorCode.FORBIDDEN, "Knowledge base disabled", status_code=403)

    doc = await get_document(db, kb.id, doc_id)
    system_config = await load_system_config(db)
    storage = build_storage(settings, system_config)
    return build_document_file_response(storage, doc)


@router.get("/documents/{doc_id}/content", response_model=V1DocumentContentOut)
async def get_v1_document_content(
    doc_id: uuid.UUID,
    request: Request,
    response: Response,
    ctx: ApiKeyContext = Depends(enforce_rate_limit),
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
) -> V1DocumentContentOut:
    kb = ctx.knowledge_base
    if kb.status == KnowledgeBaseStatus.DISABLED:
        raise AppError(ErrorCode.FORBIDDEN, "Knowledge base disabled", status_code=403)

    result = await get_document_content(db, kb, doc_id, settings=settings)
    _apply_rate_limit_headers(request, response)
    return result
