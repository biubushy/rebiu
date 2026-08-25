# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Embedding dialect 基类：按 batch_size 切分并调用上游。"""

from __future__ import annotations

from typing import Any, Literal

import httpx

from rebiu.providers.embedding._http import (
    embed_texts_in_batches,
    parse_embedding_response,
    post_json,
    resolve_effective_embedding_batch_size,
)
from rebiu.providers.embedding.payloads import (
    EmbedPurpose,
    build_request_body,
    build_request_headers,
    resolve_embed_url,
)

EmbedPurposeLit = Literal["query", "document"]


class EmbeddingDialectBase:
    def __init__(self, *, config: dict[str, Any], http_client: httpx.AsyncClient) -> None:
        self._config = config
        self._http = http_client
        self._dimension = int(config["dimension"])
        self._batch_size = resolve_effective_embedding_batch_size(config)
        self._timeout_s = float(config.get("timeout_s") or 60)

    @property
    def dimension(self) -> int:
        return self._dimension

    async def embed(
        self,
        texts: list[str],
        *,
        purpose: EmbedPurposeLit = "document",
    ) -> list[list[float]]:
        if not texts:
            return []
        return await embed_texts_in_batches(
            texts,
            batch_size=self._batch_size,
            embed_batch=lambda batch: self._embed_batch(batch, purpose=purpose),
        )

    async def _embed_batch(
        self,
        texts: list[str],
        *,
        purpose: EmbedPurposeLit,
    ) -> list[list[float]]:
        payload = await post_json(
            self._http,
            resolve_embed_url(self._config),
            headers=build_request_headers(self._config),
            body=build_request_body(self._config, texts, purpose=purpose),
            timeout_s=self._timeout_s,
        )
        return parse_embedding_response(self._config, payload)
