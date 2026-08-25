# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
"""MCP 网关 Admin 状态、启停与探测。"""

from __future__ import annotations

import time
from urllib.parse import urlparse, urlunparse

import httpx
import structlog
from arq.connections import ArqRedis
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.config import Settings
from rebiu.db.models import AdminUser
from rebiu.schemas.mcp_gateway import (
    McpGatewayProbeOut,
    McpGatewayStatusOut,
    SmokeTestErrorOut,
    SmokeTestRequest,
    SmokeTestResult,
    SmokeTestSampleRetrieveOut,
)
from rebiu.services.providers_factory import load_system_config
from rebiu.services.public_url import normalize_public_base_url, resolve_mcp_public_base_url

import redis.asyncio as aioredis

MCP_ENABLED_REDIS_KEY = "rebiu:mcp:enabled"


async def set_mcp_enabled_redis(redis: ArqRedis, enabled: bool) -> None:
    """将软启停状态写入 Redis（无 TTL）。"""
    await redis.set(MCP_ENABLED_REDIS_KEY, "1" if enabled else "0")


async def is_mcp_enabled_redis_url(redis_url: str) -> bool:
    """MCP 进程读启停；缺键或非 \"1\" 视为 disabled。"""
    client = aioredis.from_url(redis_url, decode_responses=True)
    try:
        value = await client.get(MCP_ENABLED_REDIS_KEY)
    finally:
        await client.aclose()
    return value == "1"


logger = structlog.get_logger(__name__)

_KNOWN_TOOLS = ["retrieve_chunks", "get_document_content", "list_documents", "download_document"]


def _mcp_health_url(internal_mcp_url: str) -> str:
    parsed = urlparse(internal_mcp_url)
    return urlunparse(parsed._replace(path="/health", params="", query="", fragment=""))


def _redis_enabled_value(raw: bytes | str | None) -> bool | None:
    if raw is None:
        return None
    text = raw.decode() if isinstance(raw, bytes) else str(raw)
    if text == "1":
        return True
    if text == "0":
        return False
    return None


async def _probe_mcp(http: httpx.AsyncClient, settings: Settings) -> McpGatewayProbeOut:
    url = _mcp_health_url(settings.mcp_internal_url)
    started = time.perf_counter()
    try:
        response = await http.get(url, timeout=5.0)
        latency_ms = int((time.perf_counter() - started) * 1000)
        if response.status_code == 200:
            return McpGatewayProbeOut(
                reachable=True,
                latency_ms=latency_ms,
                tool_names=list(_KNOWN_TOOLS),
            )
        return McpGatewayProbeOut(reachable=False, latency_ms=latency_ms)
    except httpx.HTTPError:
        latency_ms = int((time.perf_counter() - started) * 1000)
        return McpGatewayProbeOut(reachable=False, latency_ms=latency_ms)


async def get_mcp_gateway_status(
    session: AsyncSession,
    redis: ArqRedis,
    settings: Settings,
    http: httpx.AsyncClient,
) -> McpGatewayStatusOut:
    config = await load_system_config(session)
    raw = await redis.get(MCP_ENABLED_REDIS_KEY)
    redis_enabled = _redis_enabled_value(raw)
    db_enabled = bool(config.mcp_enabled)
    enabled = redis_enabled if redis_enabled is not None else db_enabled
    redis_sync_ok = redis_enabled is None or redis_enabled == db_enabled

    public_base_url = resolve_mcp_public_base_url(config, settings)
    probe = await _probe_mcp(http, settings)

    return McpGatewayStatusOut(
        enabled=enabled,
        public_base_url=public_base_url,
        internal_base_url=settings.mcp_internal_url,
        redis_sync_ok=redis_sync_ok,
        probe=probe,
    )


def log_mcp_admin_action(
    *,
    action: str,
    admin: AdminUser,
    enabled: bool | None = None,
    key_label: str | None = None,
    run_sample_retrieve: bool | None = None,
    success: bool | None = None,
    duration_ms: int | None = None,
) -> None:
    payload: dict[str, object] = {
        "event": "mcp_gateway_admin_action",
        "action": action,
        "admin_username": admin.username,
    }
    if enabled is not None:
        payload["enabled"] = enabled
    if key_label is not None:
        payload["key_label"] = key_label
    if run_sample_retrieve is not None:
        payload["run_sample_retrieve"] = run_sample_retrieve
    if success is not None:
        payload["success"] = success
    if duration_ms is not None:
        payload["duration_ms"] = duration_ms
    logger.info(**payload)


def _mcp_client_transport(settings: Settings, api_key: str) -> dict:
    return {
        "mcpServers": {
            "rebiu": {
                "url": settings.mcp_internal_url,
                "headers": {"Authorization": f"Bearer {api_key}"},
            }
        }
    }


async def run_smoke_test(
    session: AsyncSession,
    redis: ArqRedis,
    settings: Settings,
    payload: SmokeTestRequest,
    admin: AdminUser,
) -> SmokeTestResult:
    """协议级冒烟：FastMCP Client list_tools + 可选 retrieve；api_key 不落库、不进日志。"""
    started = time.perf_counter()

    raw = await redis.get(MCP_ENABLED_REDIS_KEY)
    redis_enabled = _redis_enabled_value(raw)
    config = await load_system_config(session)
    db_enabled = bool(config.mcp_enabled)
    enabled = redis_enabled if redis_enabled is not None else db_enabled

    def _finish(
        *,
        success: bool,
        tools: list[str] | None = None,
        sample: SmokeTestSampleRetrieveOut | None = None,
        error: SmokeTestErrorOut | None = None,
    ) -> SmokeTestResult:
        duration_ms = int((time.perf_counter() - started) * 1000)
        log_mcp_admin_action(
            action="smoke_test",
            admin=admin,
            key_label=payload.key_label,
            run_sample_retrieve=payload.run_sample_retrieve,
            success=success,
            duration_ms=duration_ms,
        )
        return SmokeTestResult(
            success=success,
            duration_ms=duration_ms,
            tools=tools or [],
            sample_retrieve=sample,
            error=error,
        )

    if not enabled:
        return _finish(
            success=False,
            error=SmokeTestErrorOut(
                code="MCP_GATEWAY_DISABLED",
                message="MCP gateway is disabled",
            ),
        )

    try:
        from fastmcp import Client
    except ImportError:
        return _finish(
            success=False,
            error=SmokeTestErrorOut(
                code="PROBE_FAILED",
                message="fastmcp is not installed on api (install rebiu[mcp])",
            ),
        )

    transport = _mcp_client_transport(settings, payload.api_key.strip())
    sample_query = (payload.sample_query or "test").strip() or "test"

    try:
        async with Client(transport) as client:
            listed = await client.list_tools()
            tool_names = [tool.name for tool in listed]
            sample: SmokeTestSampleRetrieveOut | None = None
            if payload.run_sample_retrieve:
                retrieve_started = time.perf_counter()
                try:
                    result = await client.call_tool(
                        "retrieve_chunks",
                        {"query": sample_query},
                    )
                    retrieve_ms = int((time.perf_counter() - retrieve_started) * 1000)
                    doc_ids: list[str] = []
                    if result.structured_content and isinstance(result.structured_content, dict):
                        ids = result.structured_content.get("document_ids") or []
                        for doc_id in ids:
                            doc_ids.append(str(doc_id))
                    sample = SmokeTestSampleRetrieveOut(
                        success=True,
                        document_ids=doc_ids,
                        latency_ms=retrieve_ms,
                    )
                except Exception as exc:
                    retrieve_ms = int((time.perf_counter() - retrieve_started) * 1000)
                    sample = SmokeTestSampleRetrieveOut(
                        success=False,
                        latency_ms=retrieve_ms,
                        error=str(exc),
                    )
            return _finish(success=True, tools=tool_names, sample=sample)
    except Exception as exc:
        return _finish(
            success=False,
            error=SmokeTestErrorOut(code="PROBE_FAILED", message=str(exc)),
        )


async def set_mcp_gateway_enabled(
    session: AsyncSession,
    redis: ArqRedis,
    settings: Settings,
    http: httpx.AsyncClient,
    *,
    enabled: bool,
    admin: AdminUser,
) -> McpGatewayStatusOut:
    config = await load_system_config(session)
    config.mcp_enabled = enabled
    await session.commit()
    await set_mcp_enabled_redis(redis, enabled)
    log_mcp_admin_action(action="enable" if enabled else "disable", admin=admin, enabled=enabled)
    return await get_mcp_gateway_status(session, redis, settings, http)


async def patch_mcp_public_base_url(
    session: AsyncSession,
    redis: ArqRedis,
    settings: Settings,
    http: httpx.AsyncClient,
    *,
    public_base_url: str | None,
    admin: AdminUser,
) -> McpGatewayStatusOut:
    config = await load_system_config(session)
    config.mcp_public_base_url = normalize_public_base_url(public_base_url)
    await session.commit()
    log_mcp_admin_action(action="patch_public_base_url", admin=admin)
    return await get_mcp_gateway_status(session, redis, settings, http)
