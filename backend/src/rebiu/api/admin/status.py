# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Admin 系统状态路由。"""

import httpx
from fastapi import APIRouter, Depends, Request
from qdrant_client import AsyncQdrantClient
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.api.deps import get_app_settings, get_current_admin, get_db, get_qdrant, get_redis
from rebiu.config import Settings
from rebiu.schemas.admin_ops import SystemStatusOut
from rebiu.services.system_status import get_system_status

router = APIRouter(prefix="/admin/system", tags=["admin-v1"])


@router.get("/status", response_model=SystemStatusOut)
async def system_status(
    request: Request,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
    redis=Depends(get_redis),
    qdrant: AsyncQdrantClient = Depends(get_qdrant),
    _admin=Depends(get_current_admin),
) -> SystemStatusOut:
    http: httpx.AsyncClient = request.app.state.http
    return await get_system_status(
        db,
        settings=settings,
        redis=redis,
        qdrant=qdrant,
        http=http,
    )
