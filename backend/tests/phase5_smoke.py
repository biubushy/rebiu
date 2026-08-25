"""Phase 5 smoke: custom declarative rerank adapter."""

from __future__ import annotations

import asyncio
import json
from unittest.mock import AsyncMock, MagicMock

import httpx

from rebiu.db.models import KnowledgeBase, SystemConfig
from rebiu.providers.factory import ProviderFactory
from rebiu.providers.rerank.registry import build_reranker
from rebiu.schemas.rerank_config import parse_rerank_config

CUSTOM_PAYLOAD = {
    "vendor": "custom",
    "model": "my-rerank",
    "api_key": "secret-token",
    "base_url": "https://rerank.example.com",
    "path": "/v1/rerank",
    "headers_template": {"Authorization": "Bearer {{api_key}}"},
    "request_mapping": {
        "query_field": "query",
        "documents_field": "documents",
        "top_n_field": "top_n",
        "model_field": "model",
        "fixed_body": {},
    },
    "response_mapping": {
        "results_path": "output.results",
        "index_field": "index",
        "score_field": "score",
    },
    "max_documents": 500,
}


async def _mock_custom_rerank() -> None:
    config = parse_rerank_config(CUSTOM_PAYLOAD)
    reranker = build_reranker(config, httpx.AsyncClient())
    captured: dict = {}

    async def _post(url: str, **kwargs):  # type: ignore[no-untyped-def]
        captured["url"] = url
        captured["headers"] = kwargs.get("headers")
        captured["json"] = kwargs.get("json")
        mock_response = MagicMock()
        mock_response.raise_for_status = MagicMock()
        mock_response.json = MagicMock(
            return_value={
                "output": {
                    "results": [
                        {"index": 1, "score": 0.95},
                        {"index": 0, "score": 0.05},
                    ]
                }
            }
        )
        return mock_response

    reranker._http.post = AsyncMock(side_effect=_post)  # type: ignore[attr-defined]
    ranked = await reranker.rerank("hello", ["a", "b"], 2)

    assert captured["url"] == "https://rerank.example.com/v1/rerank"
    assert captured["headers"]["Authorization"] == "Bearer secret-token"
    body = captured["json"]
    assert body["query"] == "hello"
    assert body["documents"] == ["a", "b"]
    assert body["top_n"] == 2
    assert body["model"] == "my-rerank"
    assert ranked == [(1, 0.95), (0, 0.05)]


def _factory_builds_custom() -> None:
    kb = KnowledgeBase(name="kb", qdrant_collection="kb")
    system = SystemConfig(rerank_config=dict(CUSTOM_PAYLOAD))
    factory = ProviderFactory(system, kb, httpx.AsyncClient(), MagicMock())
    reranker = factory.rerank()
    assert hasattr(reranker, "rerank")


def _parse_roundtrip() -> None:
    cfg = parse_rerank_config(CUSTOM_PAYLOAD)
    dumped = json.loads(json.dumps(cfg.model_dump(mode="json")))
    again = parse_rerank_config(dumped)
    assert again.vendor == "custom"
    assert again.path == "/v1/rerank"


def main() -> None:
    cfg = parse_rerank_config(CUSTOM_PAYLOAD)
    reranker = build_reranker(cfg, httpx.AsyncClient())
    assert hasattr(reranker, "rerank")
    _parse_roundtrip()
    _factory_builds_custom()
    asyncio.run(_mock_custom_rerank())
    print("PHASE5_OK")


if __name__ == "__main__":
    main()
