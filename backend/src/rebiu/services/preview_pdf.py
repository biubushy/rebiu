# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Legacy Office 文档 preview-pdf 端点：缓存 + Gotenberg 转换。"""

from __future__ import annotations

import uuid
from pathlib import Path

from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.db.models import Document
from rebiu.providers.storage.local_fs import LocalFsStorage
from rebiu.services.document_download import resolve_document_raw_file
from rebiu.services.env_fallback import resolve_gotenberg_timeout_s, resolve_gotenberg_url
from rebiu.services.gotenberg_client import convert_to_pdf
from rebiu.services.preview_cache import get_cached_pdf, put_cached_pdf
from rebiu.services.upload_types import file_extension, is_legacy_office_extension


async def get_or_create_legacy_preview_pdf(
    storage: LocalFsStorage,
    kb_id: uuid.UUID,
    doc: Document,
    *,
    preview_config: dict | None = None,
) -> Path:
    """返回 legacy 文档的 PDF 缓存路径（必要时触发 Gotenberg 转换）。"""
    ext = file_extension(doc.filename)
    if not is_legacy_office_extension(ext):
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "Preview PDF is only available for legacy Office formats",
            status_code=400,
        )

    layout = storage.layout
    cached = get_cached_pdf(layout, doc.id, doc.content_hash)
    if cached is not None:
        return cached

    raw_path = resolve_document_raw_file(storage, kb_id, doc.id)
    pdf_bytes = await convert_to_pdf(
        resolve_gotenberg_url(preview_config),
        raw_path.read_bytes(),
        doc.filename,
        timeout_s=resolve_gotenberg_timeout_s(preview_config),
    )
    return put_cached_pdf(layout, doc.id, doc.content_hash, pdf_bytes)
