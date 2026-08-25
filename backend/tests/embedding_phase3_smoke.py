"""Phase 3 smoke: named embedding dialects + factory + purpose mapping."""

from __future__ import annotations

import asyncio
from unittest.mock import AsyncMock, MagicMock

import httpx

from rebiu.core.exceptions import AppError
from rebiu.db.models import KnowledgeBase, SystemConfig
from rebiu.providers.embedding._http import parse_embedding_response
from rebiu.providers.embedding.payloads import build_request_body
from rebiu.providers.embedding.registry import build_embedder
from rebiu.providers.factory import ProviderFactory
from rebiu.schemas.embedding_config import parse_embedding_config

VENDORS = [
    ("openai", {"vendor": "openai", "model": "text-embedding-3-small", "api_key": "k", "dimension": 1536, "batch_size": 64}),
    ("cohere", {"vendor": "cohere", "model": "embed-multilingual-v3.0", "api_key": "k", "dimension": 1024, "batch_size": 96}),
    ("voyage", {"vendor": "voyage", "model": "voyage-3", "api_key": "k", "dimension": 1024, "batch_size": 128}),
    ("jina", {"vendor": "jina", "model": "jina-embeddings-v3", "api_key": "k", "dimension": 1024, "batch_size": 128}),
    ("mistral", {"vendor": "mistral", "model": "mistral-embed", "api_key": "k", "dimension": 1024, "batch_size": 128}),
    ("together", {"vendor": "together", "model": "togethercomputer/m2-bert-80M-8k-retrieval", "api_key": "k", "dimension": 768, "batch_size": 128}),
    (
        "dashscope",
        {
            "vendor": "dashscope",
            "model": "text-embedding-v4",
            "api_key": "k",
            "dimension": 1024,
            "batch_size": 10,
            "protocol_mode": "compatible",
        },
    ),
    ("siliconflow", {"vendor": "siliconflow", "model": "BAAI/bge-large-en-v1.5", "api_key": "k", "dimension": 1024, "batch_size": 128}),
    ("zhipu", {"vendor": "zhipu", "model": "embedding-3", "api_key": "k", "dimension": 1024, "batch_size": 64}),
    ("azure_openai", {"vendor": "azure_openai", "model": "text-embedding-3-small", "api_key": "k", "dimension": 1536, "batch_size": 64, "base_url": "https://example.openai.azure.com"}),
]


def _purpose_bodies() -> None:
    cohere_cfg = parse_embedding_config(
        {"vendor": "cohere", "model": "embed-multilingual-v3.0", "api_key": "k", "dimension": 1024, "batch_size": 96}
    ).model_dump(mode="json")
    query_body = build_request_body(cohere_cfg, ["q"], purpose="query")
    doc_body = build_request_body(cohere_cfg, ["d"], purpose="document")
    assert query_body["input_type"] == "search_query"
    assert doc_body["input_type"] == "search_document"

    voyage_cfg = parse_embedding_config(
        {"vendor": "voyage", "model": "voyage-3", "api_key": "k", "dimension": 1024, "batch_size": 128}
    ).model_dump(mode="json")
    assert build_request_body(voyage_cfg, ["q"], purpose="query")["input_type"] == "query"
    assert build_request_body(voyage_cfg, ["d"], purpose="document")["input_type"] == "document"


def _cohere_response_parse() -> None:
    cfg = {"vendor": "cohere"}
    vectors = parse_embedding_response(cfg, {"embeddings": {"float": [[0.1, 0.2], [0.3, 0.4]]}})
    assert len(vectors) == 2


async def _mock_cohere_embed() -> None:
    config = parse_embedding_config(
        {
            "vendor": "cohere",
            "model": "embed-multilingual-v3.0",
            "api_key": "test-key",
            "dimension": 2,
            "batch_size": 96,
        }
    )
    embedder = build_embedder(config, httpx.AsyncClient())
    mock_response = MagicMock()
    mock_response.raise_for_status = MagicMock()
    mock_response.json = MagicMock(return_value={"embeddings": {"float": [[0.1, 0.2]]}})
    embedder._http.post = AsyncMock(return_value=mock_response)  # type: ignore[attr-defined]
    captured: list[dict] = []

    async def _post(url, **kwargs):  # type: ignore[no-untyped-def]
        captured.append(kwargs.get("json") or {})
        return mock_response

    embedder._http.post = AsyncMock(side_effect=_post)  # type: ignore[attr-defined]
    vectors = await embedder.embed(["hello"], purpose="query")
    assert vectors == [[0.1, 0.2]]
    assert captured[0]["input_type"] == "search_query"


def _factory_builds() -> None:
    kb = KnowledgeBase(name="kb", qdrant_collection="kb")
    system = SystemConfig(
        embedding_config={
            "vendor": "openai",
            "model": "text-embedding-3-small",
            "api_key": "secret",
            "dimension": 1536,
            "batch_size": 64,
        }
    )
    factory = ProviderFactory(system, kb, httpx.AsyncClient(), MagicMock())
    embedder = factory.embedding()
    assert hasattr(embedder, "embed")


def _legacy_flat_rejected() -> None:
    try:
        parse_embedding_config(
            {
                "model": "text-embedding-v4",
                "api_key": "k",
                "dimension": 1024,
                "batch_size": 10,
            }
        )
    except AppError as exc:
        assert exc.status_code == 422
    else:
        raise AssertionError("legacy flat embedding config should raise AppError")


def main() -> None:
    for name, payload in VENDORS:
        cfg = parse_embedding_config(payload)
        embedder = build_embedder(cfg, httpx.AsyncClient())
        assert hasattr(embedder, "embed"), name
    _purpose_bodies()
    _cohere_response_parse()
    _factory_builds()
    _legacy_flat_rejected()
    asyncio.run(_mock_cohere_embed())
    print("PHASE3_OK")


if __name__ == "__main__":
    main()
