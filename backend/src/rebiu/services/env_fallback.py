# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
运行时配置：SystemConfig（数据库）优先；`.env` / Settings 仅作 mineru / gotenberg 等缺失项兜底。
embedding 与 rerank 仅使用库内 SystemConfig，不合并 EMBEDDING_* / RERANK_* 环境变量。
Admin API 读写仍为库内原始值；Provider 与预览等运行路径使用 resolve_*。
"""

from __future__ import annotations

import os
from functools import lru_cache
from typing import Any

from rebiu.config import Settings, get_settings

DEFAULT_EMBEDDING: dict[str, Any] = {}

DEFAULT_RERANK: dict[str, Any] = {}

DEFAULT_MINERU: dict[str, Any] = {
    "base_url": "https://mineru.net/api/v4",
    "language": "ch",
    "enable_formula": True,
    "enable_table": True,
    "is_ocr": True,
    "poll_interval_s": 5,
    "timeout_s": 600,
}

# Deploy Compose 栈内 Gotenberg 服务名；未在库内 / 环境变量中配置时使用。
DEFAULT_GOTENBERG_URL = "http://gotenberg:3000"


def _env_set(name: str) -> bool:
    raw = os.environ.get(name)
    return raw is not None and str(raw).strip() != ""


def _has_value(value: Any) -> bool:
    if value is None:
        return False
    if isinstance(value, str) and value.strip() == "":
        return False
    return True


def merge_config_section(stored: dict | None, fallback: dict) -> dict:
    """库内非空字段覆盖 fallback；其余保留 fallback。"""
    merged = dict(fallback)
    for key, value in (stored or {}).items():
        if not _has_value(value):
            continue
        merged[key] = value
    return merged


@lru_cache
def _settings_fallback() -> Settings:
    return get_settings()


def resolve_embedding_config(stored: dict | None) -> dict:
    """返回库内 embedding_config；不再合并 EMBEDDING_* 环境变量兜底。"""
    return dict(stored or {})


def _mineru_env_fallback() -> dict[str, Any]:
    s = _settings_fallback()
    fb = dict(DEFAULT_MINERU)
    fb["base_url"] = s.mineru_base_url
    if s.mineru_api_key:
        fb["api_key"] = s.mineru_api_key
    return fb


def resolve_rerank_config(stored: dict | None) -> dict:
    """返回库内 rerank_config；不再合并 RERANK_* 环境变量兜底。"""
    return dict(stored or {})


def resolve_mineru_config(stored: dict | None) -> dict:
    return merge_config_section(stored, _mineru_env_fallback())


def resolve_gotenberg_url(preview_config: dict | None) -> str | None:
    """
    解析 Gotenberg 基址：库内非空 URL 优先；空字符串视为未配置（回退 env / Deploy 默认）。
    显式关闭：preview_config.gotenberg_enabled == false 或环境变量 GOTENBERG_URL=（空）。
    """
    if preview_config is not None and preview_config.get("gotenberg_enabled") is False:
        return None
    if preview_config is not None:
        raw = preview_config.get("gotenberg_url")
        if isinstance(raw, str) and raw.strip():
            return raw.strip()
    if "GOTENBERG_URL" in os.environ:
        env = (_settings_fallback().gotenberg_url or "").strip()
        return env or None
    return DEFAULT_GOTENBERG_URL


def resolve_gotenberg_timeout_s(preview_config: dict | None) -> float:
    if preview_config is not None and preview_config.get("gotenberg_timeout_s") is not None:
        try:
            return max(10.0, float(preview_config["gotenberg_timeout_s"]))
        except (TypeError, ValueError):
            pass
    return 120.0


def bootstrap_system_config_dict(settings: Settings) -> dict[str, Any]:
    """
    首次 seed SystemConfig：以代码默认为基底，仅当对应环境变量显式设置时覆盖。
    """
    embedding: dict[str, Any] = dict(DEFAULT_EMBEDDING)

    rerank: dict[str, Any] = dict(DEFAULT_RERANK)

    mineru = dict(DEFAULT_MINERU)
    if _env_set("MINERU_BASE_URL"):
        mineru["base_url"] = settings.mineru_base_url
    if _env_set("MINERU_API_KEY"):
        mineru["api_key"] = settings.mineru_api_key

    preview_config: dict[str, Any] = {}
    if _env_set("GOTENBERG_URL") and settings.gotenberg_url:
        preview_config["gotenberg_url"] = settings.gotenberg_url.strip()
    else:
        preview_config["gotenberg_url"] = DEFAULT_GOTENBERG_URL

    return {
        "embedding_config": embedding,
        "rerank_config": rerank,
        "mineru_config": mineru,
        "preview_config": preview_config,
        "supported_mime_types": None,
        "storage_root": str(settings.data_path),
    }
