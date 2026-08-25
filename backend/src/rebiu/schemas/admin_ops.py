# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Admin 系统状态与任务 schemas。"""

import uuid
from datetime import datetime

from pydantic import BaseModel

from rebiu.schemas.demo_mode import DemoModeStatus
from rebiu.db.models.enums import IndexTaskStatus, IndexTaskType, KnowledgeBaseStatus


class ComponentStatus(BaseModel):
    status: str
    detail: str | None = None


class WorkerStatus(BaseModel):
    status: str
    last_heartbeat: datetime | None = None


class MinerUStatus(BaseModel):
    status: str
    queued_tasks: int = 0


class IndexQueueStatus(BaseModel):
    """queued/running/failed_24h 为全库 Document 状态聚合，非 index_tasks 单文档行。"""

    queued: int
    running: int
    failed_24h: int
    kb_rebuild_active: int = 0


class KnowledgeBaseSummary(BaseModel):
    total: int
    ready: int
    rebuilding: int
    empty: int
    disabled: int


class SystemStatusOut(BaseModel):
    api: ComponentStatus
    redis: ComponentStatus
    qdrant: ComponentStatus
    worker: WorkerStatus
    mineru: MinerUStatus
    embedding: ComponentStatus
    rerank: ComponentStatus
    index_queue: IndexQueueStatus
    knowledge_bases: KnowledgeBaseSummary
    demo_mode: DemoModeStatus


class IndexTaskOut(BaseModel):
    id: uuid.UUID
    task_type: IndexTaskType
    knowledge_base_id: uuid.UUID
    document_id: uuid.UUID | None
    status: IndexTaskStatus
    progress_pct: int
    error_message: str | None
    arq_job_id: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class IndexTaskListOut(BaseModel):
    items: list[IndexTaskOut]
    total: int
    page: int
    page_size: int
