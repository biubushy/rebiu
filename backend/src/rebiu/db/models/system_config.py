# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""SystemConfig singleton ORM。"""

from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from rebiu.db.models.base import Base


class SystemConfig(Base):
    __tablename__ = "system_config"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    embedding_config: Mapped[dict] = mapped_column(nullable=False, default=dict)
    rerank_config: Mapped[dict] = mapped_column(nullable=False, default=dict)
    mineru_config: Mapped[dict] = mapped_column(nullable=False, default=dict)
    preview_config: Mapped[dict] = mapped_column(nullable=False, default=dict)
    default_chunk_size: Mapped[int] = mapped_column(Integer, default=512, nullable=False)
    default_chunk_overlap: Mapped[int] = mapped_column(Integer, default=64, nullable=False)
    default_chunk_top_n: Mapped[int] = mapped_column(Integer, default=50, nullable=False)
    default_rerank_top_n: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    default_doc_top_k: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    default_max_return_bytes: Mapped[int] = mapped_column(Integer, default=524288, nullable=False)
    default_rate_limit_per_minute: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    embedding_queue_mode: Mapped[str] = mapped_column(String(16), default="parallel", nullable=False)
    embedding_queue_concurrency: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    preview_parsed_max_chars: Mapped[int] = mapped_column(Integer, default=51200, nullable=False)
    preview_size_warn_bytes: Mapped[int] = mapped_column(
        Integer, default=50 * 1024 * 1024, nullable=False
    )
    preview_size_max_bytes: Mapped[int] = mapped_column(
        Integer, default=100 * 1024 * 1024, nullable=False
    )
    admin_semantic_timeout_s: Mapped[float] = mapped_column(Float, default=2.5, nullable=False)
    admin_semantic_chunk_limit: Mapped[int] = mapped_column(Integer, default=80, nullable=False)
    admin_semantic_doc_limit: Mapped[int] = mapped_column(Integer, default=20, nullable=False)
    mcp_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    mcp_public_base_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    api_public_base_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    demo_mode_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    demo_mode_password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    storage_root: Mapped[str] = mapped_column(String(512), default="/workspace/data", nullable=False)
    supported_mime_types: Mapped[list] = mapped_column(nullable=False, default=list)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
