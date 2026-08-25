# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""SystemConfig Pydantic schemas。"""

from datetime import datetime

from pydantic import BaseModel, Field


class SystemConfigOut(BaseModel):
    id: int
    embedding_config: dict
    rerank_config: dict
    mineru_config: dict
    default_chunk_size: int
    default_chunk_overlap: int
    default_chunk_top_n: int
    default_rerank_top_n: int
    default_doc_top_k: int
    default_max_return_bytes: int
    default_rate_limit_per_minute: int
    embedding_queue_mode: str
    embedding_queue_concurrency: int
    preview_parsed_max_chars: int
    preview_size_warn_bytes: int
    preview_size_max_bytes: int
    admin_semantic_timeout_s: float
    admin_semantic_chunk_limit: int
    admin_semantic_doc_limit: int
    preview_config: dict
    storage_root: str
    supported_mime_types: list[str]
    mcp_enabled: bool
    mcp_public_base_url: str | None
    api_public_base_url: str | None
    updated_at: datetime
    rebuild_notice: str | None = None

    model_config = {"from_attributes": True}


class SystemConfigUpdate(BaseModel):
    embedding_config: dict | None = None
    rerank_config: dict | None = None
    mineru_config: dict | None = None
    default_chunk_size: int | None = Field(default=None, ge=64, le=8192)
    default_chunk_overlap: int | None = Field(default=None, ge=0, le=1024)
    default_chunk_top_n: int | None = Field(default=None, ge=1, le=200)
    default_rerank_top_n: int | None = Field(default=None, ge=1, le=200)
    default_doc_top_k: int | None = Field(default=None, ge=1, le=20)
    default_max_return_bytes: int | None = Field(default=None, ge=1024)
    default_rate_limit_per_minute: int | None = Field(default=None, ge=1, le=10000)
    embedding_queue_mode: str | None = Field(default=None, pattern="^(parallel|serial)$")
    embedding_queue_concurrency: int | None = Field(default=None, ge=1, le=32)
    preview_config: dict | None = None
    preview_parsed_max_chars: int | None = Field(default=None, ge=1024, le=524288)
    preview_size_warn_bytes: int | None = Field(default=None, ge=1024 * 1024, le=500 * 1024 * 1024)
    preview_size_max_bytes: int | None = Field(default=None, ge=1024 * 1024, le=1024 * 1024 * 1024)
    admin_semantic_timeout_s: float | None = Field(default=None, ge=0.5, le=120.0)
    admin_semantic_chunk_limit: int | None = Field(default=None, ge=1, le=500)
    admin_semantic_doc_limit: int | None = Field(default=None, ge=1, le=200)
    storage_root: str | None = Field(default=None, min_length=1, max_length=512)
    supported_mime_types: list[str] | None = None
    mcp_enabled: bool | None = None
    api_public_base_url: str | None = Field(default=None, max_length=512)
