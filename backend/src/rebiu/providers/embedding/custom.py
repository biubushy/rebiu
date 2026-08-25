# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""声明式 custom embedding adapter（vendor: custom）。"""

from __future__ import annotations

from typing import Any, Literal

import httpx

from rebiu.providers.embedding._http import (
    embed_texts_in_batches,
    parse_embedding_vectors,
    post_json,
    resolve_effective_embedding_batch_size,
)
from rebiu.providers.embedding.endpoints import resolve_effective_base_url, resolve_effective_path

EmbedPurpose = Literal["query", "document"]
_API_KEY_PLACEHOLDER = "{{api_key}}"


def render_custom_headers(config: dict[str, Any]) -> dict[str, str]:
    template = dict(config.get("headers_template") or {})
    api_key = str(config.get("api_key") or "")
    headers: dict[str, str] = {}
    for key, value in template.items():
        if _API_KEY_PLACEHOLDER in value and not api_key:
            continue
        headers[key] = value.replace(_API_KEY_PLACEHOLDER, api_key)
    headers.setdefault("Content-Type", "application/json")
    return headers


def _purpose_mapping(config: dict[str, Any], purpose: EmbedPurpose) -> dict[str, Any]:
    key = "request_mapping_query" if purpose == "query" else "request_mapping_document"
    return dict(config[key])


def build_custom_request_body(
    config: dict[str, Any],
    texts: list[str],
    *,
    purpose: EmbedPurpose,
) -> dict[str, Any]:
    mapping = _purpose_mapping(config, purpose)
    body: dict[str, Any] = dict(mapping.get("fixed_body") or {})
    body[str(mapping["input_field"])] = texts
    model_field = str(mapping.get("model_field") or "model")
    body[model_field] = config["model"]
    dim_field = mapping.get("dimension_field")
    if dim_field:
        body[str(dim_field)] = int(config["dimension"])
    return body


def parse_custom_response(config: dict[str, Any], payload: dict[str, Any]) -> list[list[float]]:
    resp = dict(config.get("response_mapping") or {})
    return parse_embedding_vectors(
        payload,
        embeddings_path=str(resp["embeddings_path"]),
        vector_field=str(resp.get("vector_field") or "embedding"),
        index_field=str(resp.get("index_field") or "index"),
    )


class CustomEmbedder:
    def __init__(self, *, config: dict[str, Any], http_client: httpx.AsyncClient) -> None:
        self._config = config
        self._http = http_client
        self._dimension = int(config["dimension"])
        self._batch_size = resolve_effective_embedding_batch_size(config)
        self._timeout_s = float(config.get("timeout_s") or 60)
        self._url = f"{resolve_effective_base_url(config)}{resolve_effective_path(config)}"

    @property
    def dimension(self) -> int:
        return self._dimension

    async def embed(
        self,
        texts: list[str],
        *,
        purpose: EmbedPurpose = "document",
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
        purpose: EmbedPurpose,
    ) -> list[list[float]]:
        payload = await post_json(
            self._http,
            self._url,
            headers=render_custom_headers(self._config),
            body=build_custom_request_body(self._config, texts, purpose=purpose),
            timeout_s=self._timeout_s,
        )
        return parse_custom_response(self._config, payload)


def build_custom(config: dict[str, Any], http_client: httpx.AsyncClient) -> CustomEmbedder:
    return CustomEmbedder(config=config, http_client=http_client)
