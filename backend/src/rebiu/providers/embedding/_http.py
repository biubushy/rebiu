# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Embedding 上游 HTTP 共用 transport 与运行时 batch 切分。"""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Any

import httpx

from rebiu.services.config_values import resolve_embedding_batch_size


def resolve_effective_embedding_batch_size(config: dict[str, Any]) -> int:
    """运行时单次上游请求条数：min(配置 batch_size, vendor max)。"""
    return resolve_embedding_batch_size(config)


def iter_embedding_batches(texts: list[str], batch_size: int):
    size = max(1, int(batch_size))
    for start in range(0, len(texts), size):
        yield texts[start : start + size]


async def embed_texts_in_batches(
    texts: list[str],
    *,
    batch_size: int,
    embed_batch: Callable[[list[str]], Awaitable[list[list[float]]]],
) -> list[list[float]]:
    """按 batch_size 顺序调用上游；任一批失败则整次 fail-closed（不返回部分向量）。"""
    if not texts:
        return []
    vectors: list[list[float]] = []
    for batch in iter_embedding_batches(texts, batch_size):
        vectors.extend(await embed_batch(batch))
    return vectors


async def post_json(
    client: httpx.AsyncClient,
    url: str,
    *,
    headers: dict[str, str],
    body: dict[str, Any],
    timeout_s: float,
) -> dict[str, Any]:
    response = await client.post(
        url,
        headers=headers,
        json=body,
        timeout=timeout_s,
    )
    response.raise_for_status()
    payload = response.json()
    if not isinstance(payload, dict):
        raise ValueError("embedding upstream response must be a JSON object")
    return payload


def _resolve_dot_path(data: dict[str, Any], path: str) -> Any:
    current: Any = data
    for part in path.split("."):
        if not isinstance(current, dict) or part not in current:
            raise ValueError(f"response path not found: {path}")
        current = current[part]
    return current


def parse_embedding_vectors(
    response: dict[str, Any],
    *,
    embeddings_path: str,
    vector_field: str = "embedding",
    index_field: str = "index",
) -> list[list[float]]:
    """从上游 JSON 解析向量列表并按 index 排序。"""
    items = _resolve_dot_path(response, embeddings_path)
    if not isinstance(items, list):
        raise ValueError(f"embeddings_path {embeddings_path!r} must resolve to a list")
    if not items:
        return []
    if isinstance(items[0], list):
        return items
    indexed: list[tuple[int, list[float]]] = []
    for idx, item in enumerate(items):
        if not isinstance(item, dict):
            raise ValueError("embedding response items must be objects or float vectors")
        vector = item.get(vector_field)
        if not isinstance(vector, list):
            raise ValueError(f"missing or invalid {vector_field!r} in embedding item")
        order = int(item.get(index_field, idx))
        indexed.append((order, [float(x) for x in vector]))
    indexed.sort(key=lambda pair: pair[0])
    return [vector for _, vector in indexed]


def parse_embedding_response(config: dict[str, Any], payload: dict[str, Any]) -> list[list[float]]:
    """按 vendor 解析上游 embedding 响应。"""
    vendor = str(config.get("vendor") or "")
    if vendor == "cohere":
        embeddings = payload.get("embeddings")
        if isinstance(embeddings, dict):
            floats = embeddings.get("float")
            if isinstance(floats, list):
                return [[float(x) for x in vec] for vec in floats]
        if isinstance(embeddings, list):
            if embeddings and isinstance(embeddings[0], list):
                return [[float(x) for x in vec] for vec in embeddings]
            parsed: list[list[float]] = []
            for item in embeddings:
                if isinstance(item, dict) and isinstance(item.get("embedding"), list):
                    parsed.append([float(x) for x in item["embedding"]])
            if parsed:
                return parsed
        raise ValueError("unable to parse Cohere embedding response")
    if vendor == "custom":
        from rebiu.providers.embedding.custom import parse_custom_response

        return parse_custom_response(config, payload)
    from rebiu.providers.embedding.payloads import response_parse_options

    opts = response_parse_options(config)
    return parse_embedding_vectors(payload, **opts)
