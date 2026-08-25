# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Admin SystemConfig 路由。"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.api.deps import get_current_admin, get_db, get_redis
from rebiu.schemas.system_config import SystemConfigOut, SystemConfigUpdate
from rebiu.services.demo_mode import ensure_demo_mode_writable
from rebiu.services.providers_factory import load_system_config
from rebiu.services.system_config import get_system_config_public, update_system_config

router = APIRouter(prefix="/admin/system", tags=["admin-v1"])


@router.get("/config", response_model=SystemConfigOut)
async def get_config(
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
) -> SystemConfigOut:
    return await get_system_config_public(db)


@router.put("/config", response_model=SystemConfigOut)
async def put_config(
    payload: SystemConfigUpdate,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    _admin=Depends(get_current_admin),
) -> SystemConfigOut:
    config = await load_system_config(db)
    ensure_demo_mode_writable(config)
    return await update_system_config(db, payload, redis)
