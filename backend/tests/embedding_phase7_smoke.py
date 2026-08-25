"""Phase 7 smoke: batch split, VL rejection, upstream fail-closed."""

from __future__ import annotations

import asyncio
from unittest.mock import AsyncMock, MagicMock, patch

import httpx

from rebiu.core.exceptions import AppError, ErrorCode, embedding_failure_from_exception
from rebiu.providers.embedding.dialects.openai_like import build_openai_like
from rebiu.providers.embedding.registry import resolve_max_batch_for_config
from rebiu.schemas.embedding_config import is_vl_embedding_model, parse_embedding_config
from rebiu.services.config_values import resolve_embedding_batch_size
from rebiu.services.retrieval import retrieve_chunks
from rebiu.schemas.retrieval import RetrieveRequest
from rebiu.db.models import KnowledgeBase, SystemConfig
from rebiu.db.models.enums import KnowledgeBaseStatus


def _zhipu_config() -> dict:
    return {
        "vendor": "zhipu",
        "model": "embedding-3",
        "api_key": "k",
        "dimension": 1024,
        "batch_size": 32,
    }


def _assert_vl_model_rejected() -> None:
    assert is_vl_embedding_model("qwen-vl-embed")
    try:
        parse_embedding_config(
            {
                "vendor": "zhipu",
                "model": "embedding-vl",
                "api_key": "k",
                "dimension": 1024,
                "batch_size": 32,
            }
        )
    except AppError as exc:
        assert exc.status_code == 422
    else:
        raise AssertionError("expected VL model rejection")


def _assert_zhipu_limits() -> None:
    cfg = _zhipu_config()
    assert resolve_max_batch_for_config(cfg) == 64
    assert resolve_embedding_batch_size(cfg) == 32
    try:
        parse_embedding_config({**cfg, "batch_size": 128})
    except AppError as exc:
        assert exc.status_code == 422
    else:
        raise AssertionError("expected batch_size over vendor max rejection")
    try:
        parse_embedding_config({**cfg, "dimension": 1536})
    except AppError as exc:
        assert exc.status_code == 422
    else:
        raise AssertionError("expected invalid zhipu dimension rejection")


def _assert_upstream_mapping() -> None:
    request = httpx.Request("POST", "https://api.example.com/embeddings")
    response = httpx.Response(503, request=request)
    err = httpx.HTTPStatusError("upstream", request=request, response=response)
    mapped = embedding_failure_from_exception("zhipu", err)
    assert mapped.code == ErrorCode.EMBEDDING_FAILED
    assert mapped.status_code == 502
    assert "api_key" not in mapped.message.lower()
    assert mapped.details["upstream_status"] == 503


async def _assert_zhipu_batch_split() -> None:
    """65 texts @ batch_size 32 → 3 upstream POST calls."""
    cfg = _zhipu_config()
    client = httpx.AsyncClient()
    embedder = build_openai_like(cfg, client)
    call_sizes: list[int] = []

    async def fake_post(*_args, **_kwargs):  # type: ignore[no-untyped-def]
        body = _kwargs.get("json") or {}
        inputs = body.get("input") or []
        call_sizes.append(len(inputs))
        data = [{"index": i, "embedding": [0.1, 0.2]} for i in range(len(inputs))]
        mock = MagicMock()
        mock.raise_for_status = MagicMock()
        mock.json = MagicMock(return_value={"data": data})
        return mock

    with patch.object(client, "post", side_effect=fake_post):
        vectors = await embedder.embed(["t"] * 65, purpose="document")
    assert len(vectors) == 65
    assert call_sizes == [32, 32, 1]


async def _assert_retrieval_embed_fail_closed() -> None:
    system = SystemConfig(
        embedding_config=_zhipu_config(),
        rerank_config={"vendor": "jina", "model": "jina-reranker-v2-base-multilingual", "api_key": "k"},
        default_chunk_size=512,
        default_chunk_overlap=64,
        default_chunk_top_n=5,
        default_rerank_top_n=3,
        default_doc_top_k=3,
        default_max_return_bytes=524288,
    )
    kb = KnowledgeBase(name="kb", qdrant_collection="kb", status=KnowledgeBaseStatus.READY)

    class FakeSession:
        async def scalars(self, _stmt):  # type: ignore[no-untyped-def]
            class R:
                def all(self_nonlocal):  # type: ignore[no-untyped-def]
                    return []

            return R()

    class FakeEmbedder:
        async def embed(self, texts, *, purpose="document"):  # type: ignore[no-untyped-def]
            request = httpx.Request("POST", "https://open.bigmodel.cn/api/paas/v4/embeddings")
            response = httpx.Response(500, request=request)
            raise httpx.HTTPStatusError("fail", request=request, response=response)

    class FakeReranker:
        async def rerank(self, *_a, **_k):  # type: ignore[no-untyped-def]
            raise AssertionError("rerank must not run when embed fails")

    class FakeVectorStore:
        async def search(self, *_a, **_k):  # type: ignore[no-untyped-def]
            raise AssertionError("vector_store must not run when embed fails")

    class FakeFactory:
        @staticmethod
        def from_config(_system, _kb, _http, _qdrant):  # type: ignore[no-untyped-def]
            return FakeFactory()

        def embedding(self):
            return FakeEmbedder()

        def rerank(self):
            return FakeReranker()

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
            assert exc.code == ErrorCode.EMBEDDING_FAILED
            assert exc.details.get("category") == "upstream_http"
        else:
            raise AssertionError("expected EMBEDDING_FAILED AppError")
    finally:
        retrieval_mod.ProviderFactory = original
        retrieval_mod.load_system_config = original_load


def main() -> None:
    _assert_vl_model_rejected()
    _assert_zhipu_limits()
    _assert_upstream_mapping()
    asyncio.run(_assert_zhipu_batch_split())
    asyncio.run(_assert_retrieval_embed_fail_closed())
    print("PHASE7_OK")


if __name__ == "__main__":
    main()
