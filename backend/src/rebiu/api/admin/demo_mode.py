# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
"""Admin 演示模式路由。"""

from arq.connections import ArqRedis
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.api.deps import get_current_admin, get_db, get_redis
from rebiu.db.models import AdminUser
from rebiu.schemas.demo_mode import (
    DemoModePasswordUpdateRequest,
    DemoModeStatus,
    DemoModeToggleRequest,
)
from rebiu.services.demo_mode import (
    is_demo_mode_enabled,
    set_demo_password_hash,
    verify_demo_password,
)
from rebiu.services.providers_factory import load_system_config

router = APIRouter(prefix="/admin/system", tags=["admin-v1"])

_DEMO_PWD_MAX_ATTEMPTS = 5
_DEMO_PWD_WINDOW_SECONDS = 300


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "").strip()
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def _attempt_key(admin: AdminUser, ip: str, action: str) -> str:
    return f"rebiu:demo_mode:pwd_attempt:{admin.id}:{ip}:{action}"


async def _guard_attempt_limit(redis: ArqRedis, admin: AdminUser, ip: str, action: str) -> str:
    key = _attempt_key(admin, ip, action)
    current = await redis.get(key)
    if current is not None and int(current) >= _DEMO_PWD_MAX_ATTEMPTS:
        raise HTTPException(
            status_code=429,
            detail=f"Too many demo password attempts, retry after {_DEMO_PWD_WINDOW_SECONDS} seconds",
        )
    return key


async def _record_failed_attempt(redis: ArqRedis, key: str) -> None:
    count = await redis.incr(key)
    if count == 1:
        await redis.expire(key, _DEMO_PWD_WINDOW_SECONDS)


async def _clear_failed_attempts(redis: ArqRedis, key: str) -> None:
    await redis.delete(key)


@router.get("/demo-mode", response_model=DemoModeStatus)
async def get_demo_mode_status(
    db: AsyncSession = Depends(get_db),
) -> DemoModeStatus:
    config = await load_system_config(db)
    return DemoModeStatus(enabled=is_demo_mode_enabled(config))


@router.patch("/demo-mode", response_model=DemoModeStatus)
async def toggle_demo_mode(
    body: DemoModeToggleRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    redis: ArqRedis = Depends(get_redis),
    admin: AdminUser = Depends(get_current_admin),
) -> DemoModeStatus:
    key = await _guard_attempt_limit(redis, admin, _client_ip(request), "toggle")
    config = await load_system_config(db)
    if not config.demo_mode_password_hash:
        raise HTTPException(status_code=400, detail="Demo mode password is not configured")
    if not verify_demo_password(config, body.password):
        await _record_failed_attempt(redis, key)
        raise HTTPException(status_code=401, detail="Invalid demo mode password")
    await _clear_failed_attempts(redis, key)
    config.demo_mode_enabled = body.enabled
    await db.commit()
    await db.refresh(config)
    return DemoModeStatus(enabled=config.demo_mode_enabled)


@router.patch("/demo-mode/password", response_model=DemoModeStatus)
async def update_demo_mode_password(
    body: DemoModePasswordUpdateRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    redis: ArqRedis = Depends(get_redis),
    admin: AdminUser = Depends(get_current_admin),
) -> DemoModeStatus:
    key = await _guard_attempt_limit(redis, admin, _client_ip(request), "change_password")
    config = await load_system_config(db)
    if not config.demo_mode_password_hash:
        raise HTTPException(status_code=400, detail="Demo mode password is not configured")
    if not verify_demo_password(config, body.current_password):
        await _record_failed_attempt(redis, key)
        raise HTTPException(status_code=401, detail="Invalid demo mode password")
    await _clear_failed_attempts(redis, key)
    set_demo_password_hash(config, body.new_password)
    await db.commit()
    await db.refresh(config)
    return DemoModeStatus(enabled=config.demo_mode_enabled)
