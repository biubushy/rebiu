# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""IndexTask ORM。"""

import uuid
from datetime import datetime

from sqlalchemy import Enum, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from rebiu.db.models.base import Base, GUID, TimestampMixin
from rebiu.db.models.enums import IndexTaskStatus, IndexTaskType


class IndexTask(Base, TimestampMixin):
    __tablename__ = "index_tasks"

    id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    task_type: Mapped[IndexTaskType] = mapped_column(
        Enum(IndexTaskType, native_enum=False), nullable=False
    )
    knowledge_base_id: Mapped[uuid.UUID] = mapped_column(
        GUID(), ForeignKey("knowledge_bases.id"), index=True, nullable=False
    )
    document_id: Mapped[uuid.UUID | None] = mapped_column(
        GUID(), ForeignKey("documents.id"), nullable=True
    )
    status: Mapped[IndexTaskStatus] = mapped_column(
        Enum(IndexTaskStatus, native_enum=False),
        default=IndexTaskStatus.QUEUED,
        nullable=False,
    )
    progress_pct: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    arq_job_id: Mapped[str | None] = mapped_column(String(128), nullable=True)
    mineru_task_id: Mapped[str | None] = mapped_column(String(128), nullable=True)
    started_at: Mapped[datetime | None] = mapped_column(nullable=True)
    finished_at: Mapped[datetime | None] = mapped_column(nullable=True)
