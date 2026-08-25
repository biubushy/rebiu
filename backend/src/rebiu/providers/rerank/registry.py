# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Vendor preset 解析与 rerank adapter 构建。"""

from __future__ import annotations

from typing import Any

import httpx

from rebiu.providers.base import RerankProvider
from rebiu.schemas.rerank_config import RerankConfig, parse_rerank_config
from rebiu.services.config_values import get_vendor_preset

from rebiu.providers.cloudflare._url import resolve_cloudflare_run_path

__all__ = [
    "build_reranker",
    "get_vendor_preset",
    "parse_rerank_config",
    "resolve_effective_base_url",
    "resolve_effective_path",
    "resolve_max_documents_for_config",
]

_DASHSCOPE_NATIVE_PATH = "/api/v1/services/rerank/text-rerank"
_DASHSCOPE_COMPATIBLE_PATH = "/compatible-api/v1/reranks"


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
            raise ValueError("custom rerank vendor requires base_url")
        return str(base).rstrip("/")
    preset = get_vendor_preset(vendor)
    return str(data.get("base_url") or preset.default_base_url).rstrip("/")


def resolve_effective_path(config: dict[str, Any] | Any) -> str:
    data = _as_dict(config)
    vendor = str(data["vendor"])
    if vendor == "custom":
        return str(data["path"])
    if vendor == "dashscope":
        mode = str(data.get("protocol_mode") or "compatible")
        if mode == "native":
            return _DASHSCOPE_NATIVE_PATH
        return _DASHSCOPE_COMPATIBLE_PATH
    if vendor == "cloudflare":
        return resolve_cloudflare_run_path(data)
    return get_vendor_preset(vendor).default_path


def resolve_max_documents_for_config(config: dict[str, Any] | Any) -> int:
    data = _as_dict(config)
    vendor = str(data["vendor"])
    if vendor == "custom":
        return int(data.get("max_documents", 500))
    return get_vendor_preset(vendor).max_documents


def build_reranker(
    config: RerankConfig | dict[str, Any],
    http_client: httpx.AsyncClient,
) -> RerankProvider:
    """由已校验配置构建 rerank adapter。"""
    data = _as_dict(config)
    vendor = str(data["vendor"])
    if vendor == "custom":
        from rebiu.providers.rerank.custom import build_custom

        return build_custom(data, http_client)

    preset = get_vendor_preset(vendor)
    if preset.dialect == "cohere_like":
        from rebiu.providers.rerank.dialects.cohere_like import build_cohere_like

        return build_cohere_like(data, http_client)
    if preset.dialect == "voyage":
        from rebiu.providers.rerank.dialects.voyage import build_voyage

        return build_voyage(data, http_client)
    if preset.dialect == "dashscope":
        from rebiu.providers.rerank.dialects.dashscope import build_dashscope

        return build_dashscope(data, http_client)
    if preset.dialect == "zhipu":
        from rebiu.providers.rerank.dialects.zhipu import build_zhipu

        return build_zhipu(data, http_client)
    if preset.dialect == "cloudflare":
        from rebiu.providers.rerank.dialects.cloudflare import build_cloudflare

        return build_cloudflare(data, http_client)
    raise ValueError(f"unsupported rerank dialect for vendor: {vendor}")
