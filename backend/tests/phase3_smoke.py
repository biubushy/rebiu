"""Phase 3 smoke: dialect adapters + factory build."""

from __future__ import annotations

import asyncio
from unittest.mock import AsyncMock, MagicMock

import httpx

from rebiu.providers.factory import ProviderFactory
from rebiu.providers.rerank.registry import build_reranker
from rebiu.schemas.rerank_config import parse_rerank_config
from rebiu.db.models import KnowledgeBase, SystemConfig

VENDORS = [
    ("jina", {"vendor": "jina", "model": "jina-reranker-v2-base-multilingual", "api_key": "k"}),
    ("cohere", {"vendor": "cohere", "model": "rerank-english-v3.0", "api_key": "k"}),
    ("voyage", {"vendor": "voyage", "model": "rerank-2", "api_key": "k"}),
    ("together", {"vendor": "together", "model": "mixedbread-ai/Mxbai-Rerank-Large", "api_key": "k"}),
    (
        "dashscope",
        {
            "vendor": "dashscope",
            "model": "qwen3-rerank",
            "api_key": "k",
            "protocol_mode": "compatible",
        },
    ),
    ("siliconflow", {"vendor": "siliconflow", "model": "BAAI/bge-reranker-v2-m3", "api_key": "k"}),
    ("zhipu", {"vendor": "zhipu", "model": "rerank", "api_key": "k"}),
]


async def _mock_jina_rerank() -> None:
    config = parse_rerank_config(
        {
            "vendor": "jina",
            "model": "jina-reranker-v2-base-multilingual",
            "api_key": "test-key",
        }
    )
    reranker = build_reranker(config, httpx.AsyncClient())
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
    reranker._http.post = AsyncMock(return_value=mock_response)  # type: ignore[attr-defined]
    ranked = await reranker.rerank("query", ["a", "b"], 2)
    assert ranked == [(1, 0.9), (0, 0.1)]


def _factory_builds() -> None:
    kb = KnowledgeBase(name="kb", qdrant_collection="kb")
    system = SystemConfig(
        rerank_config={
            "vendor": "jina",
            "model": "jina-reranker-v2-base-multilingual",
            "api_key": "secret",
        }
    )
    factory = ProviderFactory(system, kb, httpx.AsyncClient(), MagicMock())
    reranker = factory.rerank()
    assert hasattr(reranker, "rerank")


def main() -> None:
    for name, payload in VENDORS:
        cfg = parse_rerank_config(payload)
        reranker = build_reranker(cfg, httpx.AsyncClient())
        assert hasattr(reranker, "rerank"), name
    _factory_builds()
    asyncio.run(_mock_jina_rerank())
    print("PHASE3_OK")


if __name__ == "__main__":
    main()
