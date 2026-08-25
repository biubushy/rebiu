# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""KnowledgeBase ORM。"""

import uuid

from sqlalchemy import Enum, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from rebiu.db.models.base import Base, GUID, TimestampMixin
from rebiu.db.models.enums import KnowledgeBaseStatus


class KnowledgeBase(Base, TimestampMixin):
    __tablename__ = "knowledge_bases"

    id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[KnowledgeBaseStatus] = mapped_column(
        Enum(KnowledgeBaseStatus, native_enum=False),
        default=KnowledgeBaseStatus.EMPTY,
        nullable=False,
    )
    config_overrides: Mapped[dict | None] = mapped_column(nullable=True)
    qdrant_collection: Mapped[str] = mapped_column(String(128), nullable=False)
    embedding_model_fingerprint: Mapped[str | None] = mapped_column(String(256), nullable=True)
    document_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    ready_document_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
