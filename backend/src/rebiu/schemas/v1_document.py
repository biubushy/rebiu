# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""v1 文档列举 API 的 Pydantic 模型（对外 metadata 子集）。"""

import uuid
from datetime import datetime

from pydantic import BaseModel, Field

from rebiu.db.models.enums import DocumentStatus


class V1DocumentListItem(BaseModel):
    document_id: uuid.UUID
    filename: str
    relative_path: str
    mime_type: str
    file_size_bytes: int
    status: DocumentStatus
    created_at: datetime
    updated_at: datetime


class V1DocumentListOut(BaseModel):
    items: list[V1DocumentListItem]
    total: int
    page: int = Field(ge=1)
    page_size: int = Field(ge=1, le=100)
    path_prefix: str | None = None


class V1DocumentContentOut(BaseModel):
    document_id: uuid.UUID
    filename: str
    relative_path: str
    mime_type: str
    content: str
    truncated: bool
    download_url: str
