# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
"""对外 URL 解析：SystemConfig（DB）优先于 Settings（env）。"""

from __future__ import annotations

from rebiu.config import Settings
from rebiu.db.models import SystemConfig
from rebiu.db.session import get_session_factory, init_engine
from rebiu.services.providers_factory import load_system_config


def normalize_public_base_url(url: str | None) -> str | None:
    if url is None:
        return None
    stripped = url.strip()
    if not stripped:
        return None
    return stripped.rstrip("/")


def resolve_api_public_base_url(config: SystemConfig, settings: Settings) -> str | None:
    db_value = normalize_public_base_url(config.api_public_base_url)
    if db_value:
        return db_value
    return normalize_public_base_url(settings.api_public_base_url)


def resolve_mcp_public_base_url(config: SystemConfig, settings: Settings) -> str | None:
    db_value = normalize_public_base_url(config.mcp_public_base_url)
    if db_value:
        return db_value
    return normalize_public_base_url(settings.mcp_public_base_url)


async def fetch_resolved_api_public_base_url(settings: Settings) -> str | None:
    """MCP 等独立进程：懒初始化 DB 并解析开放 API 基址。"""
    try:
        factory = get_session_factory()
    except RuntimeError:
        init_engine(settings.database_url)
        factory = get_session_factory()
    async with factory() as session:
        config = await load_system_config(session)
        return resolve_api_public_base_url(config, settings)
