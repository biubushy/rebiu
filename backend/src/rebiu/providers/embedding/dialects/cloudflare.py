# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Cloudflare Workers AI 原生 ai/run embedding dialect。"""

from __future__ import annotations

from typing import Any, Literal

import httpx

from rebiu.providers.cloudflare._url import resolve_cloudflare_run_path
from rebiu.providers.embedding._http import (
    embed_texts_in_batches,
    post_json,
    resolve_effective_embedding_batch_size,
)
from rebiu.providers.embedding.endpoints import resolve_effective_base_url
from rebiu.providers.embedding.payloads import EmbedPurpose

EmbedPurposeLit = Literal["query", "document"]


def _model_profile(model: str) -> str:
    key = str(model or "").lower()
    if "qwen3-embedding" in key:
        return "qwen3"
    if "bge-m3" in key:
        return "bge_m3"
    return "text"


def build_cloudflare_embedding_body(
    config: dict[str, Any],
    texts: list[str],
    *,
    purpose: EmbedPurpose,
) -> dict[str, Any]:
    profile = _model_profile(str(config["model"]))
    if profile == "qwen3":
        body: dict[str, Any] = {}
        instruction = config.get("instruction")
        if instruction:
            body["instruction"] = instruction
        field = "queries" if purpose == "query" else "documents"
        body[field] = texts[0] if len(texts) == 1 else texts
        return body

    if profile == "bge_m3":
        body = {"contexts": [{"text": text} for text in texts]}
        if purpose == "query":
            if len(texts) != 1:
                raise ValueError("cloudflare bge-m3 query embedding supports one text per request")
            body["query"] = texts[0]
        truncate_inputs = config.get("truncate_inputs")
        if truncate_inputs is not None:
            body["truncate_inputs"] = bool(truncate_inputs)
        return body

    body = {"text": texts[0] if len(texts) == 1 else texts}
    pooling = config.get("pooling")
    if pooling:
        body["pooling"] = pooling
    return body


def parse_cloudflare_embedding_response(payload: dict[str, Any]) -> list[list[float]]:
    result = payload.get("result")
    if not isinstance(result, dict):
        raise ValueError("cloudflare embedding response missing result object")
    data = result.get("data")
    if isinstance(data, list):
        if not data:
            return []
        if data and isinstance(data[0], list):
            return [[float(x) for x in vec] for vec in data]
    raise ValueError("unable to parse cloudflare embedding response")


class CloudflareEmbedder:
    def __init__(self, *, config: dict[str, Any], http_client: httpx.AsyncClient) -> None:
        self._config = config
        self._http = http_client
        self._dimension = int(config["dimension"])
        self._batch_size = resolve_effective_embedding_batch_size(config)
        self._timeout_s = float(config.get("timeout_s") or 60)

    @property
    def dimension(self) -> int:
        return self._dimension

    def _headers(self) -> dict[str, str]:
        api_key = str(self._config.get("api_key") or "")
        headers = {"Content-Type": "application/json"}
        if api_key:
            headers["Authorization"] = f"Bearer {api_key}"
        return headers

    def _run_url(self) -> str:
        base = resolve_effective_base_url(self._config)
        path = resolve_cloudflare_run_path(self._config)
        return f"{base}{path}"

    async def embed(
        self,
        texts: list[str],
        *,
        purpose: EmbedPurposeLit = "document",
    ) -> list[list[float]]:
        if not texts:
            return []
        profile = _model_profile(str(self._config["model"]))
        if profile == "bge_m3" and purpose == "query":
            vectors: list[list[float]] = []
            for text in texts:
                batch_vectors = await self._embed_batch([text], purpose=purpose)
                vectors.extend(batch_vectors)
            return vectors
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
            self._run_url(),
            headers=self._headers(),
            body=build_cloudflare_embedding_body(self._config, texts, purpose=purpose),
            timeout_s=self._timeout_s,
        )
        return parse_cloudflare_embedding_response(payload)


def build_cloudflare(config: dict[str, Any], http_client: httpx.AsyncClient) -> CloudflareEmbedder:
    return CloudflareEmbedder(config=config, http_client=http_client)
