# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
Provider 工厂：SystemConfig + KB overrides 实例化 Embedding/Rerank/VectorStore。
"""

import httpx
from qdrant_client import AsyncQdrantClient

from rebiu.db.models import KnowledgeBase, SystemConfig
from rebiu.providers.base import EmbeddingProvider, RerankProvider
from rebiu.providers.embedding.registry import build_embedder
from rebiu.providers.rerank.registry import build_reranker
from rebiu.providers.vector.qdrant import QdrantVectorStore
from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.schemas.embedding_config import parse_embedding_config
from rebiu.schemas.rerank_config import parse_rerank_config


def _merge_config(base: dict, overrides: dict | None) -> dict:
    if not overrides:
        return dict(base)
    return {**base, **overrides}


class ProviderFactory:
    """按 SystemConfig 与 KB overrides 构建 Provider 实例。"""

    def __init__(
        self,
        system_config: SystemConfig,
        kb: KnowledgeBase,
        http_client: httpx.AsyncClient,
        qdrant_client: AsyncQdrantClient,
    ) -> None:
        self._system = system_config
        self._kb = kb
        self._http = http_client
        self._qdrant = qdrant_client
        self._overrides = kb.config_overrides or {}

    @classmethod
    def from_config(
        cls,
        system_config: SystemConfig,
        kb: KnowledgeBase,
        http_client: httpx.AsyncClient,
        qdrant_client: AsyncQdrantClient,
    ) -> "ProviderFactory":
        return cls(system_config, kb, http_client, qdrant_client)

    def embedding(self) -> EmbeddingProvider:
        """构建 embedding adapter；仅使用系统级 embedding_config（不接受 KB/请求覆盖）。"""
        stored = dict(self._system.embedding_config or {})
        if not stored.get("vendor"):
            raise AppError(
                ErrorCode.VALIDATION_ERROR,
                "embedding_config.vendor is required; update system embedding settings",
                status_code=503,
            )
        config = parse_embedding_config(stored)
        return build_embedder(config, self._http)

    def rerank(self) -> RerankProvider:
        """构建 rerank adapter；仅使用系统级 rerank_config（不接受 KB/请求覆盖）。"""
        stored = dict(self._system.rerank_config or {})
        if not stored.get("vendor"):
            raise AppError(
                ErrorCode.VALIDATION_ERROR,
                "rerank_config.vendor is required; update system rerank settings",
                status_code=503,
            )
        config = parse_rerank_config(stored)
        return build_reranker(config, self._http)

    def vector_store(self) -> QdrantVectorStore:
        return QdrantVectorStore(self._qdrant)


def resolve_retrieval_params(
    system_config: SystemConfig,
    kb_overrides: dict | None,
    *,
    top_k: int | None = None,
    rerank_top_n: int | None = None,
) -> tuple[int, int, int]:
    """解析 effective 检索参数与 max_return_bytes（content 接口使用 max_return_bytes）。"""
    overrides = kb_overrides or {}
    effective_top_k = int(
        top_k if top_k is not None else overrides.get("top_k", overrides.get("chunk_top_n", system_config.default_chunk_top_n))
    )
    effective_rerank_top_n = int(
        rerank_top_n
        if rerank_top_n is not None
        else overrides.get("rerank_top_n", system_config.default_rerank_top_n)
    )
    max_return_bytes = int(
        overrides.get("max_return_bytes", system_config.default_max_return_bytes)
    )
    effective_rerank_top_n = min(effective_rerank_top_n, effective_top_k)
    return effective_top_k, effective_rerank_top_n, max_return_bytes
