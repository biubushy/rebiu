# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Azure OpenAI embedding（api-key 头）。"""

from __future__ import annotations

from typing import Any

import httpx

from rebiu.providers.embedding.dialects._base import EmbeddingDialectBase


class AzureOpenAIEmbedder(EmbeddingDialectBase):
    pass


def build_azure_openai(config: dict[str, Any], http_client: httpx.AsyncClient) -> AzureOpenAIEmbedder:
    return AzureOpenAIEmbedder(config=config, http_client=http_client)
