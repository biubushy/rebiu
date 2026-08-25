# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""IndexTask 列表与详情。"""

import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.db.models import IndexTask
from rebiu.db.models.enums import IndexTaskStatus, IndexTaskType


async def list_index_tasks(
    session: AsyncSession,
    *,
    status: IndexTaskStatus | None = None,
    knowledge_base_id: uuid.UUID | None = None,
    task_type: IndexTaskType | None = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[IndexTask], int]:
    query = select(IndexTask)
    if status is not None:
        query = query.where(IndexTask.status == status)
    if knowledge_base_id is not None:
        query = query.where(IndexTask.knowledge_base_id == knowledge_base_id)
    if task_type is not None:
        query = query.where(IndexTask.task_type == task_type)
    total = await session.scalar(select(func.count()).select_from(query.subquery())) or 0
    offset = max(page - 1, 0) * page_size
    items = list(
        (
            await session.scalars(
                query.order_by(IndexTask.created_at.desc()).offset(offset).limit(page_size)
            )
        ).all()
    )
    return items, int(total)


async def get_index_task(session: AsyncSession, task_id: uuid.UUID) -> IndexTask:
    task = await session.get(IndexTask, task_id)
    if task is None:
        raise AppError(ErrorCode.NOT_FOUND, "Task not found", status_code=404)
    return task
