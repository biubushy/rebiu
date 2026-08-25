# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Admin 知识库路由。"""

import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.api.deps import get_app_settings, get_current_admin, get_db, get_qdrant, get_redis, ensure_admin_write_allowed
from rebiu.config import Settings
from rebiu.db.models.enums import KnowledgeBaseStatus
from rebiu.schemas.knowledge_base import (
    KnowledgeBaseCreate,
    KnowledgeBaseListOut,
    KnowledgeBaseOut,
    KnowledgeBaseUpdate,
)
from rebiu.services.knowledge_base import (
    create_knowledge_base,
    delete_knowledge_base,
    get_knowledge_base,
    list_knowledge_bases,
    update_knowledge_base,
)
from rebiu.services.demo_mode import (
    demo_knowledge_base_create_response,
    guard_kb_patch_in_demo,
    is_demo_mode_enabled,
)
from rebiu.services.providers_factory import build_vector_store, load_system_config

router = APIRouter(prefix="/admin/knowledge-bases", tags=["admin-v1"])


@router.get("", response_model=KnowledgeBaseListOut)
async def list_kbs(
    status: KnowledgeBaseStatus | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
) -> KnowledgeBaseListOut:
    items, total = await list_knowledge_bases(db, status=status)
    return KnowledgeBaseListOut(
        items=[KnowledgeBaseOut.model_validate(item) for item in items],
        total=total,
    )


@router.post("", response_model=KnowledgeBaseOut, status_code=status.HTTP_201_CREATED)
async def create_kb(
    payload: KnowledgeBaseCreate,
    db: AsyncSession = Depends(get_db),
    qdrant=Depends(get_qdrant),
    _admin=Depends(get_current_admin),
) -> KnowledgeBaseOut:
    system_config = await load_system_config(db)
    if is_demo_mode_enabled(system_config):
        return demo_knowledge_base_create_response(payload)
    kb = await create_knowledge_base(
        db,
        payload,
        build_vector_store(qdrant),
        system_config,
    )
    return KnowledgeBaseOut.model_validate(kb)


@router.get("/{kb_id}", response_model=KnowledgeBaseOut)
async def get_kb(
    kb_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
) -> KnowledgeBaseOut:
    kb = await get_knowledge_base(db, kb_id)
    return KnowledgeBaseOut.model_validate(kb)


@router.patch("/{kb_id}", response_model=KnowledgeBaseOut)
async def patch_kb(
    kb_id: uuid.UUID,
    payload: KnowledgeBaseUpdate,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    _admin=Depends(get_current_admin),
) -> KnowledgeBaseOut:
    system_config = await load_system_config(db)
    if is_demo_mode_enabled(system_config):
        guard_kb_patch_in_demo(payload)
        kb = await get_knowledge_base(db, kb_id)
        return KnowledgeBaseOut.model_validate(kb)
    kb = await update_knowledge_base(db, kb_id, payload, redis=redis)
    return KnowledgeBaseOut.model_validate(kb)


@router.delete("/{kb_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_kb(
    kb_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    qdrant=Depends(get_qdrant),
    redis=Depends(get_redis),
    settings: Settings = Depends(get_app_settings),
    _admin=Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> None:
    await delete_knowledge_base(
        db,
        kb_id,
        build_vector_store(qdrant),
        settings=settings,
        redis=redis,
    )
