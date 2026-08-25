"""Cloudflare Workers AI dialect unit tests."""

from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock

import httpx
import pytest

from rebiu.providers.embedding.dialects.cloudflare import (
    build_cloudflare_embedding_body,
    parse_cloudflare_embedding_response,
)
from rebiu.providers.embedding.endpoints import resolve_effective_path
from rebiu.providers.embedding.registry import build_embedder
from rebiu.providers.rerank.registry import build_reranker, resolve_effective_path as rerank_path
from rebiu.schemas.embedding_config import parse_embedding_config
from rebiu.schemas.rerank_config import parse_rerank_config


def test_parse_cloudflare_embedding_config() -> None:
    cfg = parse_embedding_config(
        {
            "vendor": "cloudflare",
            "model": "@cf/baai/bge-large-en-v1.5",
            "account_id": "acct-123",
            "api_key": "cf-token",
            "dimension": 1024,
            "batch_size": 64,
            "pooling": "cls",
        }
    )
    assert cfg.vendor == "cloudflare"
    assert cfg.account_id == "acct-123"
    assert cfg.pooling == "cls"


def test_parse_cloudflare_rerank_config() -> None:
    cfg = parse_rerank_config(
        {
            "vendor": "cloudflare",
            "model": "@cf/baai/bge-reranker-base",
            "account_id": "acct-456",
            "api_key": "cf-token",
        }
    )
    assert cfg.vendor == "cloudflare"
    assert cfg.account_id == "acct-456"


def test_cloudflare_run_path_encodes_model() -> None:
    cfg = parse_embedding_config(
        {
            "vendor": "cloudflare",
            "model": "@cf/baai/bge-large-en-v1.5",
            "account_id": "acct-123",
            "api_key": "k",
            "dimension": 1024,
            "batch_size": 64,
        }
    ).model_dump(mode="json")
    path = resolve_effective_path(cfg)
    assert path == "/accounts/acct-123/ai/run/%40cf%2Fbaai%2Fbge-large-en-v1.5"


def test_cloudflare_text_embedding_body() -> None:
    cfg = {
        "vendor": "cloudflare",
        "model": "@cf/baai/bge-large-en-v1.5",
        "pooling": "mean",
    }
    body = build_cloudflare_embedding_body(cfg, ["hello", "world"], purpose="document")
    assert body == {"text": ["hello", "world"], "pooling": "mean"}


def test_cloudflare_qwen3_purpose_fields() -> None:
    cfg = {
        "vendor": "cloudflare",
        "model": "@cf/qwen/qwen3-embedding-0.6b",
        "instruction": "retrieve passages",
    }
    query_body = build_cloudflare_embedding_body(cfg, ["q1"], purpose="query")
    doc_body = build_cloudflare_embedding_body(cfg, ["d1", "d2"], purpose="document")
    assert query_body["queries"] == "q1"
    assert query_body["instruction"] == "retrieve passages"
    assert doc_body["documents"] == ["d1", "d2"]


def test_cloudflare_bge_m3_document_body() -> None:
    cfg = {"vendor": "cloudflare", "model": "@cf/baai/bge-m3", "truncate_inputs": True}
    body = build_cloudflare_embedding_body(cfg, ["doc-a", "doc-b"], purpose="document")
    assert body["contexts"] == [{"text": "doc-a"}, {"text": "doc-b"}]
    assert body["truncate_inputs"] is True
    assert "query" not in body


def test_cloudflare_bge_m3_query_body() -> None:
    cfg = {"vendor": "cloudflare", "model": "@cf/baai/bge-m3"}
    body = build_cloudflare_embedding_body(cfg, ["search me"], purpose="query")
    assert body["query"] == "search me"
    assert body["contexts"] == [{"text": "search me"}]


def test_parse_cloudflare_embedding_vectors() -> None:
    payload = {"result": {"data": [[0.1, 0.2], [0.3, 0.4]], "shape": [2, 2]}}
    assert parse_cloudflare_embedding_response(payload) == [[0.1, 0.2], [0.3, 0.4]]


@pytest.mark.asyncio
async def test_cloudflare_rerank_request_and_response() -> None:
    config = parse_rerank_config(
        {
            "vendor": "cloudflare",
            "model": "@cf/baai/bge-reranker-base",
            "account_id": "acct-rerank",
            "api_key": "test-key",
        }
    )
    reranker = build_reranker(config, httpx.AsyncClient())
    captured: dict = {}

    async def _post(url: str, **kwargs):  # type: ignore[no-untyped-def]
        captured["url"] = url
        captured["json"] = kwargs.get("json")
        mock_response = MagicMock()
        mock_response.raise_for_status = MagicMock()
        mock_response.json = MagicMock(
            return_value={
                "result": {
                    "response": [
                        {"id": 1, "score": 0.91},
                        {"id": 0, "score": 0.12},
                    ]
                }
            }
        )
        return mock_response

    reranker._http.post = AsyncMock(side_effect=_post)  # type: ignore[attr-defined]
    ranked = await reranker.rerank("query", ["a", "b"], 2)

    assert "/accounts/acct-rerank/ai/run/" in captured["url"]
    assert captured["json"]["query"] == "query"
    assert captured["json"]["contexts"] == [{"text": "a"}, {"text": "b"}]
    assert captured["json"]["top_k"] == 2
    assert ranked == [(1, 0.91), (0, 0.12)]


@pytest.mark.asyncio
async def test_cloudflare_embedder_roundtrip() -> None:
    config = parse_embedding_config(
        {
            "vendor": "cloudflare",
            "model": "@cf/baai/bge-large-en-v1.5",
            "account_id": "acct-embed",
            "api_key": "k",
            "dimension": 1024,
            "batch_size": 64,
        }
    )
    embedder = build_embedder(config, httpx.AsyncClient())

    async def _post(url: str, **kwargs):  # type: ignore[no-untyped-def]
        assert kwargs["headers"]["Authorization"] == "Bearer k"
        mock_response = MagicMock()
        mock_response.raise_for_status = MagicMock()
        mock_response.json = MagicMock(
            return_value={"result": {"data": [[0.1, 0.2]], "shape": [1, 2]}}
        )
        return mock_response

    embedder._http.post = AsyncMock(side_effect=_post)  # type: ignore[attr-defined]
    vectors = await embedder.embed(["hello"], purpose="document")
    assert vectors == [[0.1, 0.2]]


def test_cloudflare_rerank_path_helper() -> None:
    cfg = parse_rerank_config(
        {
            "vendor": "cloudflare",
            "model": "@cf/baai/bge-reranker-base",
            "account_id": "acct",
            "api_key": "k",
        }
    ).model_dump(mode="json")
    assert rerank_path(cfg).endswith("bge-reranker-base")
