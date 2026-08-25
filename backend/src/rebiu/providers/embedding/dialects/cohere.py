# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Cohere embed dialect（texts + input_type）。"""

from __future__ import annotations

from typing import Any

import httpx

from rebiu.providers.embedding.dialects._base import EmbeddingDialectBase


def build_cohere(config: dict[str, Any], http_client: httpx.AsyncClient) -> EmbeddingDialectBase:
    return EmbeddingDialectBase(config=config, http_client=http_client)
