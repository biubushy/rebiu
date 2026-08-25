"""Rerank dialect adapter unit tests (quickstart Scenario 4)."""

from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock

import httpx
import pytest

from rebiu.providers.rerank.registry import (
    build_reranker,
    resolve_effective_path,
    resolve_max_documents_for_config,
)
from rebiu.schemas.rerank_config import parse_rerank_config


@pytest.mark.asyncio
async def test_jina_cohere_like_request_and_response() -> None:
    config = parse_rerank_config(
        {
            "vendor": "jina",
            "model": "jina-reranker-v2-base-multilingual",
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
                "results": [
                    {"index": 1, "relevance_score": 0.9},
                    {"index": 0, "relevance_score": 0.1},
                ]
            }
        )
        return mock_response

    reranker._http.post = AsyncMock(side_effect=_post)  # type: ignore[attr-defined]
    ranked = await reranker.rerank("query", ["a", "b"], 2)

    assert captured["url"].endswith("/rerank")
    assert captured["json"]["top_n"] == 2
    assert ranked == [(1, 0.9), (0, 0.1)]


@pytest.mark.asyncio
async def test_voyage_uses_top_k_field() -> None:
    config = parse_rerank_config(
        {"vendor": "voyage", "model": "rerank-2", "api_key": "k"}
    )
    reranker = build_reranker(config, httpx.AsyncClient())
    captured: dict = {}

    async def _post(url: str, **kwargs):  # type: ignore[no-untyped-def]
        captured["json"] = kwargs.get("json")
        mock_response = MagicMock()
        mock_response.raise_for_status = MagicMock()
        mock_response.json = MagicMock(
            return_value={"data": [{"index": 0, "relevance_score": 0.5}]}
        )
        return mock_response

    reranker._http.post = AsyncMock(side_effect=_post)  # type: ignore[attr-defined]
    await reranker.rerank("q", ["doc"], 1)
    assert captured["json"]["top_k"] == 1


def test_dashscope_compatible_path() -> None:
    cfg = parse_rerank_config(
        {
            "vendor": "dashscope",
            "model": "qwen3-rerank",
            "api_key": "k",
            "protocol_mode": "compatible",
        }
    )
    assert resolve_effective_path(cfg) == "/compatible-api/v1/reranks"


def test_zhipu_max_documents_limit() -> None:
    cfg = {"vendor": "zhipu", "model": "rerank", "api_key": "k"}
    assert resolve_max_documents_for_config(cfg) == 128


@pytest.mark.asyncio
async def test_custom_dot_path_response() -> None:
    config = parse_rerank_config(
        {
            "vendor": "custom",
            "model": "my-rerank",
            "api_key": "token",
            "base_url": "https://rerank.example.com",
            "path": "/v1/rerank",
            "headers_template": {"Authorization": "Bearer {{api_key}}"},
            "request_mapping": {
                "query_field": "query",
                "documents_field": "documents",
                "top_n_field": "top_n",
                "model_field": "model",
            },
            "response_mapping": {
                "results_path": "output.results",
                "index_field": "index",
                "score_field": "score",
            },
            "max_documents": 500,
        }
    )
    reranker = build_reranker(config, httpx.AsyncClient())

    async def _post(url: str, **kwargs):  # type: ignore[no-untyped-def]
        assert kwargs["headers"]["Authorization"] == "Bearer token"
        mock_response = MagicMock()
        mock_response.raise_for_status = MagicMock()
        mock_response.json = MagicMock(
            return_value={"output": {"results": [{"index": 0, "score": 0.7}]}}
        )
        return mock_response

    reranker._http.post = AsyncMock(side_effect=_post)  # type: ignore[attr-defined]
    ranked = await reranker.rerank("q", ["a"], 1)
    assert ranked == [(0, 0.7)]
