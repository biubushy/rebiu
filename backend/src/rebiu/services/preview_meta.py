# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""文档 preview-meta 组装：预览策略、Tab 可用性与端点路径。"""

from __future__ import annotations

import uuid
from pathlib import Path

from rebiu.core.exceptions import AppError
from rebiu.db.models import Document
from rebiu.db.models.enums import DocumentStatus
from rebiu.db.models.system_config import SystemConfig
from rebiu.providers.storage.local_fs import LocalFsStorage
from rebiu.schemas.preview import ParsedTabAvailability, PreviewEndpoints, PreviewMetaOut
from rebiu.services.document_download import resolve_document_raw_file
from rebiu.services.env_fallback import resolve_gotenberg_url
from rebiu.services.gotenberg_client import is_converter_available
from rebiu.services.upload_types import (
    file_extension,
    resolve_preview_mode,
    resolve_size_tier,
)


def _doc_base_path(kb_id: uuid.UUID, doc_id: uuid.UUID) -> str:
    return f"/admin/knowledge-bases/{kb_id}/documents/{doc_id}"


def _resolve_fulltext_path(doc: Document) -> Path | None:
    if doc.fulltext_path:
        path = Path(doc.fulltext_path)
        if path.is_file():
            return path
    return None


def resolve_parsed_tab(doc: Document) -> ParsedTabAvailability:
    """有 fulltext 产物即可预览解析内容，不必等到 status=ready。"""
    fulltext_path = _resolve_fulltext_path(doc)
    if fulltext_path is not None:
        if fulltext_path.stat().st_size == 0:
            return "empty"
        return "available"
    if doc.status == DocumentStatus.READY:
        return "empty"
    return "disabled"


async def build_preview_meta(
    storage: LocalFsStorage,
    kb_id: uuid.UUID,
    doc: Document,
    *,
    system_config: SystemConfig,
) -> PreviewMetaOut:
    """构建 preview-meta 响应；原文缺失时 404。"""
    try:
        resolve_document_raw_file(storage, kb_id, doc.id)
    except AppError:
        raise

    preview_cfg = getattr(system_config, "preview_config", None) or {}
    ext = file_extension(doc.filename)
    size_tier = resolve_size_tier(
        doc.file_size_bytes,
        warn_bytes=system_config.preview_size_warn_bytes,
        max_bytes=system_config.preview_size_max_bytes,
    )
    original_mode = resolve_preview_mode(
        ext,
        doc.file_size_bytes,
        max_bytes=system_config.preview_size_max_bytes,
    )
    parsed_tab = resolve_parsed_tab(doc)
    converter_available = await is_converter_available(resolve_gotenberg_url(preview_cfg))

    warnings: list[str] = []
    if size_tier == "warn":
        warnings.append("file_large")
    if original_mode == "converted_pdf" and not converter_available:
        warnings.append("converter_unavailable")

    base = _doc_base_path(kb_id, doc.id)
    endpoints = PreviewEndpoints(
        download=f"{base}/download",
        preview_pdf=f"{base}/preview-pdf" if original_mode == "converted_pdf" else None,
        parsed_text=f"{base}/parsed-text" if parsed_tab != "disabled" else None,
    )

    return PreviewMetaOut(
        document_id=doc.id,
        filename=doc.filename,
        extension=ext,
        mime_type=doc.mime_type,
        file_size_bytes=doc.file_size_bytes,
        content_hash=doc.content_hash,
        status=doc.status,
        original_mode=original_mode,
        size_tier=size_tier,
        parsed_tab=parsed_tab,
        converter_available=converter_available,
        warnings=warnings,
        endpoints=endpoints,
    )
