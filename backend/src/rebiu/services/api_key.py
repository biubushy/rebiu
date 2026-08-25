# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""API Key 创建、列表、撤销、PATCH 禁用/限流。"""

import uuid
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.core.security import api_key_prefix, generate_api_key, hash_api_key
from rebiu.db.models import ApiKey, SystemConfig
from rebiu.schemas.api_key import ApiKeyCreate, ApiKeyCreatedOut, ApiKeyUpdate
from rebiu.services.knowledge_base import get_knowledge_base


async def list_api_keys(session: AsyncSession, kb_id: uuid.UUID) -> list[ApiKey]:
    await get_knowledge_base(session, kb_id)
    return list(
        (
            await session.scalars(
                select(ApiKey)
                .where(
                    ApiKey.knowledge_base_id == kb_id,
                    ApiKey.revoked_at.is_(None),
                )
                .order_by(ApiKey.created_at.desc())
            )
        ).all()
    )


async def create_api_key(
    session: AsyncSession,
    kb_id: uuid.UUID,
    payload: ApiKeyCreate,
    system_config: SystemConfig,
) -> ApiKeyCreatedOut:
    await get_knowledge_base(session, kb_id)
    plain_key = generate_api_key()
    record = ApiKey(
        knowledge_base_id=kb_id,
        name=payload.name,
        key_hash=hash_api_key(plain_key),
        key_prefix=api_key_prefix(plain_key),
        rate_limit_per_minute=payload.rate_limit_per_minute
        or system_config.default_rate_limit_per_minute,
    )
    session.add(record)
    await session.commit()
    await session.refresh(record)
    return ApiKeyCreatedOut(
        id=record.id,
        key=plain_key,
        key_prefix=record.key_prefix,
        knowledge_base_id=record.knowledge_base_id,
    )


async def patch_api_key(
    session: AsyncSession,
    kb_id: uuid.UUID,
    key_id: uuid.UUID,
    payload: ApiKeyUpdate,
) -> ApiKey:
    await get_knowledge_base(session, kb_id)
    record = await session.scalar(
        select(ApiKey).where(
            ApiKey.id == key_id,
            ApiKey.knowledge_base_id == kb_id,
        )
    )
    if record is None:
        raise AppError(ErrorCode.NOT_FOUND, "API key not found", status_code=404)
    if record.revoked_at is not None:
        raise AppError(
            ErrorCode.KNOWLEDGE_BASE_UNAVAILABLE,
            "Revoked API key cannot be updated",
            status_code=409,
        )
    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        return record
    if "enabled" in updates and updates["enabled"] is not None:
        record.enabled = updates["enabled"]
    if "rate_limit_per_minute" in updates:
        record.rate_limit_per_minute = updates["rate_limit_per_minute"]
    await session.commit()
    await session.refresh(record)
    return record


async def revoke_api_key(session: AsyncSession, kb_id: uuid.UUID, key_id: uuid.UUID) -> None:
    await get_knowledge_base(session, kb_id)
    record = await session.scalar(
        select(ApiKey).where(
            ApiKey.id == key_id,
            ApiKey.knowledge_base_id == kb_id,
        )
    )
    if record is None:
        raise AppError(ErrorCode.NOT_FOUND, "API key not found", status_code=404)
    if record.revoked_at is not None:
        return
    record.enabled = False
    record.revoked_at = datetime.now(UTC)
    await session.commit()
