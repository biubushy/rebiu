# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""阿里云百炼 DashScope embedding（compatible / native dense）。"""

from __future__ import annotations

from typing import Any

import httpx

from rebiu.providers.embedding.dialects._base import EmbeddingDialectBase


class DashScopeEmbedder(EmbeddingDialectBase):
    pass


def build_dashscope(config: dict[str, Any], http_client: httpx.AsyncClient) -> DashScopeEmbedder:
    return DashScopeEmbedder(config=config, http_client=http_client)
