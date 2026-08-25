# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Vendor preset 解析与 embedding adapter 构建。"""

from __future__ import annotations

from typing import Any

import httpx

from rebiu.providers.base import EmbeddingProvider
from rebiu.providers.embedding.endpoints import (
    resolve_effective_base_url,
    resolve_effective_path,
)
from rebiu.schemas.embedding_config import EmbeddingConfig, parse_embedding_config
from rebiu.services.config_values import (
    get_embedding_vendor_preset,
    resolve_embedding_max_batch,
)

__all__ = [
    "build_embedder",
    "get_embedding_vendor_preset",
    "parse_embedding_config",
    "resolve_effective_base_url",
    "resolve_effective_path",
    "resolve_max_batch_for_config",
]


def _as_dict(config: dict[str, Any] | Any) -> dict[str, Any]:
    if hasattr(config, "model_dump"):
        return config.model_dump(mode="json")
    return dict(config)


def resolve_max_batch_for_config(config: dict[str, Any] | Any) -> int:
    return resolve_embedding_max_batch(_as_dict(config))


def build_embedder(
    config: EmbeddingConfig | dict[str, Any],
    http_client: httpx.AsyncClient,
) -> EmbeddingProvider:
    """由已校验配置构建 embedding adapter。"""
    data = _as_dict(config)
    vendor = str(data["vendor"])
    if vendor == "custom":
        from rebiu.providers.embedding.custom import build_custom

        return build_custom(data, http_client)

    preset = get_embedding_vendor_preset(vendor)
    if preset.dialect == "openai_like":
        from rebiu.providers.embedding.dialects.openai_like import build_openai_like

        return build_openai_like(data, http_client)
    if preset.dialect == "cohere_embed":
        from rebiu.providers.embedding.dialects.cohere import build_cohere

        return build_cohere(data, http_client)
    if preset.dialect == "voyage":
        from rebiu.providers.embedding.dialects.voyage import build_voyage

        return build_voyage(data, http_client)
    if preset.dialect == "dashscope":
        from rebiu.providers.embedding.dialects.dashscope import build_dashscope

        return build_dashscope(data, http_client)
    if preset.dialect == "azure_openai":
        from rebiu.providers.embedding.dialects.azure_openai import build_azure_openai

        return build_azure_openai(data, http_client)
    if preset.dialect == "cloudflare":
        from rebiu.providers.embedding.dialects.cloudflare import build_cloudflare

        return build_cloudflare(data, http_client)
    raise ValueError(f"unsupported embedding dialect for vendor: {vendor}")
