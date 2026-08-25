# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""索引编排：入队、状态迁移辅助。"""

import uuid
from datetime import UTC, datetime

from arq.connections import ArqRedis
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.db.models import Document, IndexTask
from rebiu.db.models.enums import DocumentStatus, IndexTaskStatus, IndexTaskType
from rebiu.services.document_pipeline import PipelineStep, detect_resume_step, enqueue_pipeline_step


def kb_rebuild_job_id(kb_id: uuid.UUID) -> str:
    return f"rebuild:{kb_id}"


async def enqueue_document_index(
    redis: ArqRedis,
    document_id: uuid.UUID,
    *,
    session: AsyncSession | None = None,
    doc: Document | None = None,
    step: PipelineStep | None = None,
) -> PipelineStep:
    """新文档或续跑：自动检测阶段并入队。"""
    if step is None:
        if session is not None and doc is not None:
            step = await detect_resume_step(session, doc)
        else:
            step = PipelineStep.PARSE
    await enqueue_pipeline_step(redis, document_id, step)
    return step


async def _upsert_kb_rebuild_index_task(session: AsyncSession, kb_id: uuid.UUID) -> IndexTask:
    job_id = kb_rebuild_job_id(kb_id)
    task = await session.scalar(
        select(IndexTask).where(
            IndexTask.arq_job_id == job_id,
            IndexTask.task_type == IndexTaskType.KB_REBUILD,
        )
    )
    if task is None:
        task = IndexTask(
            task_type=IndexTaskType.KB_REBUILD,
            knowledge_base_id=kb_id,
            document_id=None,
            status=IndexTaskStatus.QUEUED,
            arq_job_id=job_id,
            progress_pct=0,
        )
        session.add(task)
    else:
        task.status = IndexTaskStatus.QUEUED
        task.error_message = None
        task.progress_pct = 0
        task.started_at = None
        task.finished_at = None
    await session.flush()
    return task


async def enqueue_kb_rebuild(
    redis: ArqRedis,
    kb_id: uuid.UUID,
    *,
    session: AsyncSession,
) -> None:
    """排队 KB 全量重建，并写入/更新 KB_REBUILD IndexTask。"""
    job_id = kb_rebuild_job_id(kb_id)
    await _upsert_kb_rebuild_index_task(session, kb_id)
    await redis.enqueue_job(
        "rebuild_knowledge_base",
        str(kb_id),
        _job_id=job_id,
    )


async def update_kb_rebuild_index_task(
    session: AsyncSession,
    kb_id: uuid.UUID,
    *,
    status: IndexTaskStatus,
    error_message: str | None = None,
    progress_pct: int | None = None,
) -> None:
    """Worker 生命周期内同步 KB rebuild 对应的 IndexTask。"""
    job_id = kb_rebuild_job_id(kb_id)
    task = await session.scalar(select(IndexTask).where(IndexTask.arq_job_id == job_id))
    if task is None:
        return
    task.status = status
    now = datetime.now(UTC)
    if status == IndexTaskStatus.RUNNING:
        task.started_at = now
        task.finished_at = None
        task.error_message = None
    elif status in (IndexTaskStatus.COMPLETED, IndexTaskStatus.FAILED):
        task.finished_at = now
    if error_message is not None:
        task.error_message = error_message
    if progress_pct is not None:
        task.progress_pct = progress_pct


async def create_index_task(
    session: AsyncSession,
    *,
    kb_id: uuid.UUID,
    document_id: uuid.UUID,
    arq_job_id: str,
) -> IndexTask:
    task = IndexTask(
        task_type=IndexTaskType.DOCUMENT_INDEX,
        knowledge_base_id=kb_id,
        document_id=document_id,
        status=IndexTaskStatus.QUEUED,
        arq_job_id=arq_job_id,
    )
    session.add(task)
    await session.flush()
    return task


async def set_document_status(
    session: AsyncSession,
    document: Document,
    status: DocumentStatus,
    *,
    error_message: str | None = None,
) -> None:
    document.status = status
    if error_message is not None:
        document.error_message = error_message
    await session.commit()
