# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Voyage embedding dialect（input_type query/document）。"""

from __future__ import annotations

from typing import Any

import httpx

from rebiu.providers.embedding.dialects._base import EmbeddingDialectBase


class VoyageEmbedder(EmbeddingDialectBase):
    pass


def build_voyage(config: dict[str, Any], http_client: httpx.AsyncClient) -> VoyageEmbedder:
    return VoyageEmbedder(config=config, http_client=http_client)
