# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Admin 文档统一查询请求/响应模型。"""

import uuid
from datetime import datetime
from enum import Enum
from typing import Literal

from pydantic import BaseModel, Field, field_validator

from rebiu.db.models.enums import DocumentStatus


class DocumentQuerySort(str, Enum):
    RELEVANCE = "relevance"
    FILENAME = "filename"
    RELATIVE_PATH = "relative_path"
    FILE_SIZE_BYTES = "file_size_bytes"
    UPDATED_AT = "updated_at"


class DocumentQuerySortOrder(str, Enum):
    ASC = "asc"
    DESC = "desc"


class DocumentQuerySearchMode(str, Enum):
    """有 q 时 keyword=仅文件名/路径；semantic=仅向量语义；不可混用。"""

    KEYWORD = "keyword"
    SEMANTIC = "semantic"


class DocumentQueryFilters(BaseModel):
    status: list[DocumentStatus] = Field(default_factory=list)
    mime_types: list[str] = Field(default_factory=list)
    updated_from: datetime | None = None
    updated_to: datetime | None = None
    created_from: datetime | None = None
    created_to: datetime | None = None
    file_size_min: int | None = Field(default=None, ge=0)
    file_size_max: int | None = Field(default=None, ge=0)


class DocumentQueryRequest(BaseModel):
    q: str | None = None
    path_prefix: str | None = None
    limit_to_subtree: bool = False
    filters: DocumentQueryFilters | None = None
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=25, ge=1, le=100)
    sort: DocumentQuerySort = DocumentQuerySort.RELEVANCE
    sort_order: DocumentQuerySortOrder = DocumentQuerySortOrder.DESC
    search_mode: DocumentQuerySearchMode = DocumentQuerySearchMode.KEYWORD

    @field_validator("q", mode="before")
    @classmethod
    def strip_q(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if isinstance(value, str):
            stripped = value.strip()
            return stripped if stripped else None
        return value


class SemanticStatus(str, Enum):
    OK = "ok"
    SKIPPED = "skipped"
    DEGRADED = "degraded"
    UNAVAILABLE = "unavailable"


class DocumentQuerySemanticChunk(BaseModel):
    score: float
    text: str
    char_start: int = 0
    char_end: int = 0


class DocumentQueryResultItem(BaseModel):
    id: uuid.UUID
    filename: str
    relative_path: str
    status: DocumentStatus
    mime_type: str
    file_size_bytes: int
    updated_at: datetime
    match_tier: int
    match_sources: list[str]
    semantic_snippet: str | None = None
    semantic_score: float | None = None
    semantic_indexed: bool = True
    semantic_chunks: list[DocumentQuerySemanticChunk] = Field(default_factory=list)

    model_config = {"from_attributes": True}


class DocumentQueryResponse(BaseModel):
    items: list[DocumentQueryResultItem]
    total: int
    page: int
    page_size: int
    semantic_status: SemanticStatus
    warnings: list[str] = Field(default_factory=list)
