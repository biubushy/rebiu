# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""FastAPI 依赖注入。"""

from collections.abc import AsyncGenerator

from arq.connections import ArqRedis
from fastapi import Depends, Header, HTTPException, Request
from qdrant_client import AsyncQdrantClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.config import Settings, get_settings
from rebiu.core.security import decode_access_token
from rebiu.db.models import AdminUser
from rebiu.db.session import get_db_session
from rebiu.services.demo_mode import ensure_demo_mode_writable
from rebiu.services.providers_factory import load_system_config


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async for session in get_db_session():
        yield session


def get_app_settings() -> Settings:
    return get_settings()


def get_redis(request: Request) -> ArqRedis:
    return request.app.state.redis


def get_qdrant(request: Request) -> AsyncQdrantClient:
    return request.app.state.qdrant


async def get_current_admin(
    authorization: str | None = Header(default=None, alias="Authorization"),
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
) -> AdminUser:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token")
    token = authorization.split(" ", 1)[1]
    try:
        payload = decode_access_token(
            token, secret=settings.jwt_secret, algorithms=[settings.jwt_algorithm]
        )
    except ValueError as exc:
        raise HTTPException(status_code=401, detail="Invalid token") from exc
    username = payload.get("sub")
    if not username:
        raise HTTPException(status_code=401, detail="Invalid token subject")
    admin = await db.scalar(select(AdminUser).where(AdminUser.username == username))
    if admin is None:
        raise HTTPException(status_code=401, detail="Admin not found")
    return admin


async def ensure_admin_write_allowed(
    db: AsyncSession = Depends(get_db),
) -> None:
    config = await load_system_config(db)
    ensure_demo_mode_writable(config)
