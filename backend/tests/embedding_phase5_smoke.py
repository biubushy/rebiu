"""Phase 5 smoke: custom declarative embedding adapter."""

from __future__ import annotations

import asyncio
import json
from unittest.mock import AsyncMock, MagicMock

import httpx

from rebiu.db.models import KnowledgeBase, SystemConfig
from rebiu.providers.factory import ProviderFactory
from rebiu.providers.embedding.registry import build_embedder
from rebiu.schemas.embedding_config import parse_embedding_config

CUSTOM_PAYLOAD = {
    "vendor": "custom",
    "model": "my-embed",
    "api_key": "secret-token",
    "dimension": 768,
    "batch_size": 32,
    "base_url": "https://embed.example.com",
    "path": "/v1/embeddings",
    "headers_template": {"Authorization": "Bearer {{api_key}}"},
    "request_mapping_query": {
        "input_field": "input",
        "model_field": "model",
        "dimension_field": "dimensions",
        "fixed_body": {"input_type": "query"},
    },
    "request_mapping_document": {
        "input_field": "input",
        "model_field": "model",
        "dimension_field": "dimensions",
        "fixed_body": {"input_type": "document"},
    },
    "response_mapping": {
        "embeddings_path": "data",
        "vector_field": "embedding",
        "index_field": "index",
    },
    "max_batch": 64,
}


async def _mock_custom_embed() -> None:
    config = parse_embedding_config(CUSTOM_PAYLOAD)
    embedder = build_embedder(config, httpx.AsyncClient())
    captured: list[dict] = []

    async def _post(url: str, **kwargs):  # type: ignore[no-untyped-def]
        captured.append({"url": url, "headers": kwargs.get("headers"), "json": kwargs.get("json")})
        mock_response = MagicMock()
        mock_response.raise_for_status = MagicMock()
        mock_response.json = MagicMock(
            return_value={
                "data": [
                    {"index": 0, "embedding": [0.1, 0.2, 0.3]},
                ]
            }
        )
        return mock_response

    embedder._http.post = AsyncMock(side_effect=_post)  # type: ignore[attr-defined]

    query_vectors = await embedder.embed(["hello"], purpose="query")
    doc_vectors = await embedder.embed(["chunk"], purpose="document")

    assert captured[0]["url"] == "https://embed.example.com/v1/embeddings"
    assert captured[0]["headers"]["Authorization"] == "Bearer secret-token"
    assert captured[0]["json"]["input"] == ["hello"]
    assert captured[0]["json"]["input_type"] == "query"
    assert captured[0]["json"]["dimensions"] == 768
    assert captured[1]["json"]["input"] == ["chunk"]
    assert captured[1]["json"]["input_type"] == "document"
    assert query_vectors == [[0.1, 0.2, 0.3]]
    assert doc_vectors == [[0.1, 0.2, 0.3]]


def _factory_builds_custom() -> None:
    kb = KnowledgeBase(name="kb", qdrant_collection="kb")
    system = SystemConfig(embedding_config=dict(CUSTOM_PAYLOAD))
    factory = ProviderFactory(system, kb, httpx.AsyncClient(), MagicMock())
    embedder = factory.embedding()
    assert hasattr(embedder, "embed")


def _parse_roundtrip() -> None:
    cfg = parse_embedding_config(CUSTOM_PAYLOAD)
    dumped = json.loads(json.dumps(cfg.model_dump(mode="json")))
    again = parse_embedding_config(dumped)
    assert again.vendor == "custom"
    assert again.path == "/v1/embeddings"


def main() -> None:
    cfg = parse_embedding_config(CUSTOM_PAYLOAD)
    embedder = build_embedder(cfg, httpx.AsyncClient())
    assert hasattr(embedder, "embed")
    _parse_roundtrip()
    _factory_builds_custom()
    asyncio.run(_mock_custom_embed())
    print("PHASE5_OK")


if __name__ == "__main__":
    main()
