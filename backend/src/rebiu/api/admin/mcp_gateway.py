# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
"""Admin MCP 网关：状态与软启停。"""

import httpx
from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.api.deps import get_app_settings, get_current_admin, get_db, get_redis, ensure_admin_write_allowed
from rebiu.config import Settings
from rebiu.db.models import AdminUser
from rebiu.schemas.mcp_gateway import (
    McpEnabledPatch,
    McpGatewayStatusOut,
    McpPublicBaseUrlPatch,
    SmokeTestRequest,
    SmokeTestResult,
)
from rebiu.services.mcp_gateway import (
    get_mcp_gateway_status,
    patch_mcp_public_base_url,
    run_smoke_test,
    set_mcp_gateway_enabled,
)

router = APIRouter(prefix="/admin/mcp", tags=["admin-v1"])


def _http_client(request: Request) -> httpx.AsyncClient:
    return request.app.state.http


@router.get("/status", response_model=McpGatewayStatusOut)
async def mcp_status(
    request: Request,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    settings: Settings = Depends(get_app_settings),
    _admin: AdminUser = Depends(get_current_admin),
) -> McpGatewayStatusOut:
    return await get_mcp_gateway_status(db, redis, settings, _http_client(request))


@router.patch("/enabled", response_model=McpGatewayStatusOut)
async def patch_mcp_enabled(
    payload: McpEnabledPatch,
    request: Request,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    settings: Settings = Depends(get_app_settings),
    admin: AdminUser = Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> McpGatewayStatusOut:
    return await set_mcp_gateway_enabled(
        db,
        redis,
        settings,
        _http_client(request),
        enabled=payload.enabled,
        admin=admin,
    )


@router.patch("/public-base-url", response_model=McpGatewayStatusOut)
async def patch_mcp_public_url(
    payload: McpPublicBaseUrlPatch,
    request: Request,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    settings: Settings = Depends(get_app_settings),
    admin: AdminUser = Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> McpGatewayStatusOut:
    return await patch_mcp_public_base_url(
        db,
        redis,
        settings,
        _http_client(request),
        public_base_url=payload.public_base_url,
        admin=admin,
    )


@router.post("/smoke-test", response_model=SmokeTestResult)
async def mcp_smoke_test(
    payload: SmokeTestRequest,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    settings: Settings = Depends(get_app_settings),
    admin: AdminUser = Depends(get_current_admin),
    _write=Depends(ensure_admin_write_allowed),
) -> SmokeTestResult:
    return await run_smoke_test(db, redis, settings, payload, admin)
