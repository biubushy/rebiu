# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""文档预览 API 响应模型。"""

from __future__ import annotations

import uuid
from typing import Literal

from pydantic import BaseModel

from rebiu.db.models.enums import DocumentStatus

OriginalPreviewMode = Literal["direct", "converted_pdf", "html_sandbox", "download_only"]
SizeTier = Literal["normal", "warn", "download_only"]
ParsedTabAvailability = Literal["available", "empty", "disabled"]


class PreviewEndpoints(BaseModel):
    download: str
    preview_pdf: str | None = None
    parsed_text: str | None = None


class PreviewMetaOut(BaseModel):
    document_id: uuid.UUID
    filename: str
    extension: str
    mime_type: str
    file_size_bytes: int
    content_hash: str
    status: DocumentStatus
    original_mode: OriginalPreviewMode
    size_tier: SizeTier
    parsed_tab: ParsedTabAvailability
    converter_available: bool
    warnings: list[str]
    endpoints: PreviewEndpoints


class ParsedTextOut(BaseModel):
    text: str
    total_chars: int
    returned_chars: int
    truncated: bool
    max_chars: int
