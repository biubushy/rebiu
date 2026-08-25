"""Phase 7 smoke: rerank limits, VL rejection, upstream fail-closed."""

from __future__ import annotations

import asyncio
from unittest.mock import AsyncMock, MagicMock

import httpx
import pydantic

from rebiu.core.exceptions import AppError, ErrorCode, rerank_document_limit_error, rerank_failure_from_exception
from rebiu.schemas.rerank_config import is_vl_rerank_model, parse_rerank_config
from rebiu.services.retrieval import retrieve_chunks
from rebiu.schemas.retrieval import RetrieveRequest
from rebiu.db.models import KnowledgeBase, SystemConfig
from rebiu.db.models.enums import KnowledgeBaseStatus
from rebiu.providers.rerank.registry import build_reranker, resolve_max_documents_for_config


def _assert_vl_model_rejected() -> None:
    assert is_vl_rerank_model("qwen-vl-rerank")
    try:
        parse_rerank_config(
            {"vendor": "jina", "model": "jina-vl-rerank", "api_key": "k"}
        )
    except AppError as exc:
        assert exc.status_code == 422
    else:
        raise AssertionError("expected VL model rejection")


def _assert_zhipu_limit() -> None:
    cfg = {"vendor": "zhipu", "model": "rerank", "api_key": "k"}
    assert resolve_max_documents_for_config(cfg) == 128
    err = rerank_document_limit_error("zhipu", 129, 128)
    assert err.code == ErrorCode.RERANK_FAILED
    assert err.status_code == 400
    assert err.details["category"] == "document_limit"


def _assert_upstream_mapping() -> None:
    request = httpx.Request("POST", "https://api.example.com/rerank")
    response = httpx.Response(503, request=request)
    err = httpx.HTTPStatusError("upstream", request=request, response=response)
    mapped = rerank_failure_from_exception("jina", err)
    assert mapped.code == ErrorCode.RERANK_FAILED
    assert mapped.status_code == 502
    assert "api_key" not in mapped.message.lower()
    assert mapped.details["upstream_status"] == 503


async def _assert_retrieval_over_limit_fail_closed() -> None:
    """129 docs with zhipu config → document_limit before HTTP."""
    system = SystemConfig(
        rerank_config={"vendor": "zhipu", "model": "rerank", "api_key": "k"},
        default_chunk_size=512,
        default_chunk_overlap=64,
        default_chunk_top_n=200,
        default_rerank_top_n=10,
        default_doc_top_k=3,
        default_max_return_bytes=524288,
    )
    kb = KnowledgeBase(
        name="kb",
        qdrant_collection="kb",
        status=KnowledgeBaseStatus.READY,
    )

    class FakeSession:
        async def scalars(self, _stmt):  # type: ignore[no-untyped-def]
            class R:
                def all(self_nonlocal):  # type: ignore[no-untyped-def]
                    return []

            return R()

    class FakeEmbedder:
        async def embed(self, texts):  # type: ignore[no-untyped-def]
            return [[0.1] * 8 for _ in texts]

    class FakeVectorStore:
        async def search(self, _collection, _vector, top_k):  # type: ignore[no-untyped-def]
            from rebiu.providers.base import ScoredPoint

            return [
                ScoredPoint(
                    id=str(i),
                    score=0.5,
                    payload={
                        "document_id": "00000000-0000-0000-0000-000000000001",
                        "chunk_id": f"00000000-0000-0000-0000-0000000000{i:02d}",
                        "char_start": 0,
                        "char_end": 1,
                        "structure_path": "",
                    },
                )
                for i in range(129)
            ]

    class FakeFactory:
        @staticmethod
        def from_config(_system, _kb, _http, _qdrant):  # type: ignore[no-untyped-def]
            return FakeFactory()

        def embedding(self):
            return FakeEmbedder()

        def rerank(self):
            cfg = parse_rerank_config(system.rerank_config)
            reranker = build_reranker(cfg, httpx.AsyncClient())
            reranker.rerank = AsyncMock(side_effect=AssertionError("rerank must not be called"))
            return reranker

        def vector_store(self):
            return FakeVectorStore()

    import rebiu.services.retrieval as retrieval_mod

    original = retrieval_mod.ProviderFactory
    original_load = retrieval_mod.load_system_config
    retrieval_mod.ProviderFactory = FakeFactory  # type: ignore[misc,assignment]
    retrieval_mod.load_system_config = AsyncMock(return_value=system)  # type: ignore[assignment]

    try:
        try:
            await retrieve_chunks(
                FakeSession(),  # type: ignore[arg-type]
                kb,
                RetrieveRequest(query="test"),
                settings=MagicMock(),
                http_client=httpx.AsyncClient(),
                qdrant_client=MagicMock(),
                trace_id="t",
            )
        except AppError as exc:
            assert exc.code == ErrorCode.RERANK_FAILED
            assert exc.details.get("category") == "document_limit"
            assert exc.details.get("count") == 129
        else:
            raise AssertionError("expected document_limit AppError")
    finally:
        retrieval_mod.ProviderFactory = original
        retrieval_mod.load_system_config = original_load


async def _assert_upstream_fail_closed() -> None:
    config = parse_rerank_config(
        {"vendor": "jina", "model": "jina-reranker-v2-base-multilingual", "api_key": "k"}
    )
    reranker = build_reranker(config, httpx.AsyncClient())
    mock_response = MagicMock()
    mock_response.raise_for_status = MagicMock(
        side_effect=httpx.HTTPStatusError(
            "fail",
            request=httpx.Request("POST", "https://api.jina.ai/v1/rerank"),
            response=httpx.Response(500, request=httpx.Request("POST", "https://api.jina.ai/v1/rerank")),
        )
    )
    reranker._http.post = AsyncMock(return_value=mock_response)  # type: ignore[attr-defined]
    try:
        await reranker.rerank("q", ["a"], 1)
    except httpx.HTTPStatusError:
        mapped = rerank_failure_from_exception("jina", httpx.HTTPStatusError(
            "fail",
            request=httpx.Request("POST", "https://api.jina.ai/v1/rerank"),
            response=httpx.Response(500, request=httpx.Request("POST", "https://api.jina.ai/v1/rerank")),
        ))
        assert mapped.status_code == 502
    else:
        raise AssertionError("expected HTTPStatusError from adapter")


def _assert_retrieve_body_still_valid() -> None:
    req = RetrieveRequest.model_validate({"query": "hello", "top_k": 5})
    assert req.query == "hello"


def main() -> None:
    _assert_vl_model_rejected()
    _assert_zhipu_limit()
    _assert_upstream_mapping()
    _assert_retrieve_body_still_valid()
    asyncio.run(_assert_upstream_fail_closed())
    asyncio.run(_assert_retrieval_over_limit_fail_closed())
    print("PHASE7_OK")


if __name__ == "__main__":
    main()
