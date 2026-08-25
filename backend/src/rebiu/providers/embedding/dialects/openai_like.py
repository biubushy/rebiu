# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""OpenAI 兼容 embedding dialect（OpenAI / Mistral / Together / Jina / SiliconFlow / 智谱）。"""

from __future__ import annotations

from typing import Any

import httpx

from rebiu.providers.embedding.dialects._base import EmbeddingDialectBase


class OpenAILikeEmbedder(EmbeddingDialectBase):
    pass


def build_openai_like(config: dict[str, Any], http_client: httpx.AsyncClient) -> OpenAILikeEmbedder:
    return OpenAILikeEmbedder(config=config, http_client=http_client)
