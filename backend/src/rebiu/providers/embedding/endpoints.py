# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Embedding vendor 有效 URL / path 解析。"""

from __future__ import annotations

from typing import Any

from rebiu.services.config_values import (
    _DASHSCOPE_EMBED_COMPATIBLE_PATH,
    _DASHSCOPE_EMBED_NATIVE_PATH,
    get_embedding_vendor_preset,
)
from rebiu.providers.cloudflare._url import resolve_cloudflare_run_path


def _as_dict(config: dict[str, Any] | Any) -> dict[str, Any]:
    if hasattr(config, "model_dump"):
        return config.model_dump(mode="json")
    return dict(config)


def resolve_effective_base_url(config: dict[str, Any] | Any) -> str:
    data = _as_dict(config)
    vendor = str(data["vendor"])
    if vendor == "custom":
        base = data.get("base_url")
        if not base:
            raise ValueError("custom embedding vendor requires base_url")
        return str(base).rstrip("/")
    preset = get_embedding_vendor_preset(vendor)
    return str(data.get("base_url") or preset.default_base_url).rstrip("/")


def resolve_effective_path(config: dict[str, Any] | Any) -> str:
    data = _as_dict(config)
    vendor = str(data["vendor"])
    if vendor == "custom":
        return str(data["path"])
    if vendor == "dashscope":
        mode = str(data.get("protocol_mode") or "compatible")
        if mode == "native":
            return _DASHSCOPE_EMBED_NATIVE_PATH
        return _DASHSCOPE_EMBED_COMPATIBLE_PATH
    if vendor == "cloudflare":
        return resolve_cloudflare_run_path(data)
    return get_embedding_vendor_preset(vendor).default_path
