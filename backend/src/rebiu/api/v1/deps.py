# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""v1 API 依赖：API Key 鉴权与 Redis 限流。"""

import time
from dataclasses import dataclass
from datetime import UTC, datetime

from arq.connections import ArqRedis
from fastapi import Depends, Header, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.api.deps import get_db, get_redis
from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.core.security import hash_api_key
from rebiu.db.models import ApiKey, KnowledgeBase
from rebiu.services.demo_mode import is_demo_mode_enabled, demo_mode_blocked
from rebiu.services.providers_factory import load_system_config


@dataclass
class ApiKeyContext:
    api_key: ApiKey
    knowledge_base: KnowledgeBase


async def get_api_key_context(
    request: Request,
    authorization: str | None = Header(default=None, alias="Authorization"),
    db: AsyncSession = Depends(get_db),
) -> ApiKeyContext:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise AppError(ErrorCode.UNAUTHORIZED, "Missing bearer token", status_code=401)
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise AppError(ErrorCode.UNAUTHORIZED, "Missing bearer token", status_code=401)

    key_hash = hash_api_key(token)
    record = await db.scalar(
        select(ApiKey).where(
            ApiKey.key_hash == key_hash,
            ApiKey.enabled.is_(True),
            ApiKey.revoked_at.is_(None),
        )
    )
    if record is None:
        raise AppError(ErrorCode.UNAUTHORIZED, "Invalid API key", status_code=401)

    system_config = await load_system_config(db)
    if is_demo_mode_enabled(system_config):
        demo_mode_blocked()

    kb = await db.get(KnowledgeBase, record.knowledge_base_id)
    if kb is None:
        raise AppError(ErrorCode.UNAUTHORIZED, "Knowledge base not found for key", status_code=401)

    record.total_requests += 1
    record.last_used_at = datetime.now(UTC)
    await db.commit()

    request.state.api_key = record
    return ApiKeyContext(api_key=record, knowledge_base=kb)


async def enforce_rate_limit(
    request: Request,
    ctx: ApiKeyContext = Depends(get_api_key_context),
    redis: ArqRedis = Depends(get_redis),
    db: AsyncSession = Depends(get_db),
) -> ApiKeyContext:
    system_config = await load_system_config(db)
    limit = ctx.api_key.rate_limit_per_minute or system_config.default_rate_limit_per_minute
    window = int(time.time()) // 60
    redis_key = f"ratelimit:apikey:{ctx.api_key.id}:{window}"
    count = await redis.incr(redis_key)
    if count == 1:
        await redis.expire(redis_key, 60)

    remaining = max(limit - int(count), 0)
    reset_at = (window + 1) * 60
    request.state.rate_limit_limit = limit
    request.state.rate_limit_remaining = remaining
    request.state.rate_limit_reset = reset_at

    if count > limit:
        raise AppError(
            ErrorCode.RATE_LIMITED,
            "Rate limit exceeded",
            status_code=429,
            details={"limit": limit, "reset": reset_at},
        )
    return ctx
