# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Admin API Key 路由。"""

import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.api.deps import get_current_admin, get_db, ensure_admin_write_allowed
from rebiu.schemas.api_key import ApiKeyCreate, ApiKeyCreatedOut, ApiKeyListOut, ApiKeyOut, ApiKeyUpdate
from rebiu.services.api_key import create_api_key, list_api_keys, patch_api_key, revoke_api_key

router = APIRouter(prefix="/admin/knowledge-bases/{kb_id}/api-keys", tags=["admin-v1"])


@router.get("", response_model=ApiKeyListOut)
async def get_api_keys(
    kb_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
) -> ApiKeyListOut:
    items = await list_api_keys(db, kb_id)
    return ApiKeyListOut(
        items=[ApiKeyOut.model_validate(item) for item in items],
        total=len(items),
    )


@router.post("", response_model=ApiKeyCreatedOut, status_code=status.HTTP_201_CREATED)
async def post_api_key(
    kb_id: uuid.UUID,
    payload: ApiKeyCreate,
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> ApiKeyCreatedOut:
    from rebiu.services.providers_factory import load_system_config

    system_config = await load_system_config(db)
    return await create_api_key(db, kb_id, payload, system_config)


@router.patch("/{key_id}", response_model=ApiKeyOut)
async def patch_api_key_route(
    kb_id: uuid.UUID,
    key_id: uuid.UUID,
    payload: ApiKeyUpdate,
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> ApiKeyOut:
    record = await patch_api_key(db, kb_id, key_id, payload)
    return ApiKeyOut.model_validate(record)


@router.delete("/{key_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_api_key(
    kb_id: uuid.UUID,
    key_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _admin=Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> None:
    await revoke_api_key(db, kb_id, key_id)
