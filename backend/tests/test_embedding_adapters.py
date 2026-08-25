"""Embedding dialect adapter unit tests (quickstart Scenarios 3 / 4)."""

from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock, patch

import httpx
import pytest

from rebiu.providers.embedding.endpoints import resolve_effective_path
from rebiu.providers.embedding.payloads import build_request_body
from rebiu.providers.embedding.registry import (
    build_embedder,
    resolve_max_batch_for_config,
)
from rebiu.providers.embedding.dialects.openai_like import build_openai_like
from rebiu.schemas.embedding_config import parse_embedding_config


@pytest.mark.asyncio
async def test_cohere_purpose_input_type() -> None:
    config = parse_embedding_config(
        {
            "vendor": "cohere",
            "model": "embed-multilingual-v3.0",
            "api_key": "test-key",
            "dimension": 1024,
            "batch_size": 96,
        }
    )
    embedder = build_embedder(config, httpx.AsyncClient())
    captured: dict = {}

    async def _post(url: str, **kwargs):  # type: ignore[no-untyped-def]
        captured["json"] = kwargs.get("json")
        mock_response = MagicMock()
        mock_response.raise_for_status = MagicMock()
        mock_response.json = MagicMock(
            return_value={"embeddings": {"float": [[0.1, 0.2]]}}
        )
        return mock_response

    embedder._http.post = AsyncMock(side_effect=_post)  # type: ignore[attr-defined]
    await embedder.embed(["hello"], purpose="query")
    assert captured["json"]["input_type"] == "search_query"

    captured.clear()
    await embedder.embed(["doc"], purpose="document")
    assert captured["json"]["input_type"] == "search_document"


@pytest.mark.asyncio
async def test_voyage_purpose_input_type() -> None:
    cfg = parse_embedding_config(
        {
            "vendor": "voyage",
            "model": "voyage-3",
            "api_key": "k",
            "dimension": 1024,
            "batch_size": 128,
        }
    ).model_dump(mode="json")
    assert build_request_body(cfg, ["q"], purpose="query")["input_type"] == "query"
    assert build_request_body(cfg, ["d"], purpose="document")["input_type"] == "document"


def test_dashscope_compatible_path() -> None:
    cfg = parse_embedding_config(
        {
            "vendor": "dashscope",
            "model": "text-embedding-v4",
            "api_key": "k",
            "dimension": 1024,
            "batch_size": 10,
            "protocol_mode": "compatible",
        }
    )
    assert resolve_effective_path(cfg.model_dump(mode="json")) == "/compatible-mode/v1/embeddings"


def test_zhipu_max_batch_limit() -> None:
    cfg = {"vendor": "zhipu", "model": "embedding-3", "api_key": "k"}
    assert resolve_max_batch_for_config(cfg) == 64


@pytest.mark.asyncio
async def test_zhipu_batch_split_on_embed() -> None:
    cfg = {
        "vendor": "zhipu",
        "model": "embedding-3",
        "api_key": "k",
        "dimension": 2,
        "batch_size": 32,
    }
    client = httpx.AsyncClient()
    embedder = build_openai_like(cfg, client)
    call_sizes: list[int] = []

    async def fake_post(*_args, **_kwargs):  # type: ignore[no-untyped-def]
        body = _kwargs.get("json") or {}
        inputs = body.get("input") or []
        call_sizes.append(len(inputs))
        mock = MagicMock()
        mock.raise_for_status = MagicMock()
        mock.json = MagicMock(
            return_value={
                "data": [
                    {"index": i, "embedding": [0.1, 0.2]}
                    for i in range(len(inputs))
                ]
            }
        )
        return mock

    with patch.object(client, "post", side_effect=fake_post):
        vectors = await embedder.embed(["t"] * 65, purpose="document")
    assert len(vectors) == 65
    assert call_sizes == [32, 32, 1]


@pytest.mark.asyncio
async def test_custom_dual_purpose_mapping() -> None:
    config = parse_embedding_config(
        {
            "vendor": "custom",
            "model": "my-embed",
            "api_key": "token",
            "dimension": 2,
            "batch_size": 32,
            "base_url": "https://embed.example.com",
            "path": "/v1/embeddings",
            "headers_template": {"Authorization": "Bearer {{api_key}}"},
            "request_mapping_query": {
                "input_field": "input",
                "model_field": "model",
                "fixed_body": {"input_type": "query"},
            },
            "request_mapping_document": {
                "input_field": "input",
                "model_field": "model",
                "fixed_body": {"input_type": "document"},
            },
            "response_mapping": {
                "embeddings_path": "data",
                "vector_field": "embedding",
                "index_field": "index",
            },
            "max_batch": 64,
        }
    )
    embedder = build_embedder(config, httpx.AsyncClient())
    captured: list[dict] = []

    async def _post(url: str, **kwargs):  # type: ignore[no-untyped-def]
        captured.append(kwargs.get("json") or {})
        mock_response = MagicMock()
        mock_response.raise_for_status = MagicMock()
        mock_response.json = MagicMock(
            return_value={"data": [{"index": 0, "embedding": [0.1, 0.2]}]}
        )
        return mock_response

    embedder._http.post = AsyncMock(side_effect=_post)  # type: ignore[attr-defined]
    await embedder.embed(["q"], purpose="query")
    await embedder.embed(["d"], purpose="document")
    assert captured[0]["input_type"] == "query"
    assert captured[1]["input_type"] == "document"
