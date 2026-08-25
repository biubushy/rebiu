# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Admin 索引任务路由。"""

import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.api.deps import get_current_admin, get_db
from rebiu.db.models.enums import IndexTaskStatus, IndexTaskType
from rebiu.schemas.admin_ops import IndexTaskListOut, IndexTaskOut
from rebiu.services.index_tasks import get_index_task, list_index_tasks

router = APIRouter(prefix="/admin/tasks", tags=["admin-v1"])


@router.get("", response_model=IndexTaskListOut)
async def list_tasks(
    status: IndexTaskStatus | None = Query(default=None),
    knowledge_base_id: uuid.UUID | None = Query(default=None),
    task_type: IndexTaskType | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
) -> IndexTaskListOut:
    items, total = await list_index_tasks(
        db,
        status=status,
        knowledge_base_id=knowledge_base_id,
        task_type=task_type,
        page=page,
        page_size=page_size,
    )
    return IndexTaskListOut(
        items=[IndexTaskOut.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{task_id}", response_model=IndexTaskOut)
async def get_task(
    task_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
) -> IndexTaskOut:
    task = await get_index_task(db, task_id)
    return IndexTaskOut.model_validate(task)
