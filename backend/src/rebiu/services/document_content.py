# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""v1 文档 parsed fulltext 二次取回。"""

import uuid
from pathlib import Path

from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.config import Settings
from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.db.models import Document, KnowledgeBase
from rebiu.db.models.enums import DocumentStatus, KnowledgeBaseStatus
from rebiu.schemas.v1_document import V1DocumentContentOut
from rebiu.services.config_resolver import resolve_effective_config
from rebiu.services.document import get_document
from rebiu.services.providers_factory import load_system_config
from rebiu.services.public_url import resolve_api_public_base_url
from rebiu.services.retrieval import _guard_knowledge_base, truncate_text


def _format_download_url(settings: Settings, document_id: uuid.UUID, public_base: str | None) -> str:
    path = f"/v1/documents/{document_id}/download"
    if public_base:
        return f"{public_base}{path}"
    return path


async def get_document_content(
    session: AsyncSession,
    kb: KnowledgeBase,
    doc_id: uuid.UUID,
    *,
    settings: Settings,
) -> V1DocumentContentOut:
    if kb.status == KnowledgeBaseStatus.DISABLED:
        raise AppError(ErrorCode.FORBIDDEN, "Knowledge base disabled", status_code=403)
    _guard_knowledge_base(kb)

    doc = await get_document(session, kb.id, doc_id)
    if doc.status != DocumentStatus.READY:
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "Document is not ready",
            status_code=409,
            details={"document_id": str(doc.id), "status": doc.status.value},
        )
    if not doc.fulltext_path:
        raise AppError(ErrorCode.NOT_FOUND, "Document fulltext not found", status_code=404)

    fulltext_path = Path(doc.fulltext_path)
    if not fulltext_path.is_file():
        raise AppError(ErrorCode.NOT_FOUND, "Document fulltext not found", status_code=404)

    system_config = await load_system_config(session)
    effective = resolve_effective_config(system_config, kb.config_overrides)
    fulltext = fulltext_path.read_text(encoding="utf-8")
    content, truncated = truncate_text(fulltext, effective.max_return_bytes)
    public_base = resolve_api_public_base_url(system_config, settings)

    return V1DocumentContentOut(
        document_id=doc.id,
        filename=doc.filename,
        relative_path=doc.relative_path,
        mime_type=doc.mime_type,
        content=content,
        truncated=truncated,
        download_url=_format_download_url(settings, doc.id, public_base),
    )
