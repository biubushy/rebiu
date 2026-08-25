# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
检索流水线：embed → Qdrant → rerank → chunk 级响应 + document_ids 去重审计。
"""

import time
import uuid
from dataclasses import dataclass
from pathlib import Path

import httpx
from qdrant_client import AsyncQdrantClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.config import Settings
from rebiu.core.exceptions import AppError, ErrorCode, embedding_failure_from_exception, rerank_document_limit_error, rerank_failure_from_exception
from rebiu.db.models import Document, KnowledgeBase
from rebiu.db.models.enums import KnowledgeBaseStatus
from rebiu.providers.base import ScoredPoint
from rebiu.providers.factory import ProviderFactory
from rebiu.providers.rerank.registry import resolve_max_documents_for_config
from rebiu.schemas.retrieval import (
    RetrieveMeta,
    RetrieveParameters,
    RetrieveRequest,
    RetrieveResponse,
    RetrievedChunkOut,
)
from rebiu.services.config_resolver import resolve_effective_config
from rebiu.services.providers_factory import load_system_config


@dataclass
class RankedChunkHit:
    document_id: uuid.UUID
    chunk_id: uuid.UUID
    score: float
    char_start: int
    char_end: int
    structure_path: str
    text: str


def aggregate_documents_by_max_score(
    hits: list[RankedChunkHit],
    doc_top_k: int,
) -> list[tuple[uuid.UUID, float, list[RankedChunkHit]]]:
    """同文档多 chunk 取 max 分，返回 Top-K 文档（Admin 语义查询等复用）。"""
    grouped: dict[uuid.UUID, list[RankedChunkHit]] = {}
    for hit in hits:
        grouped.setdefault(hit.document_id, []).append(hit)

    ranked_docs: list[tuple[uuid.UUID, float, list[RankedChunkHit]]] = []
    for document_id, chunks in grouped.items():
        best_score = max(chunk.score for chunk in chunks)
        ranked_docs.append((document_id, best_score, chunks))

    ranked_docs.sort(key=lambda item: item[1], reverse=True)
    return ranked_docs[:doc_top_k]


def dedupe_document_ids_by_max_score(hits: list[RankedChunkHit]) -> list[uuid.UUID]:
    """从命中 chunks 去重 document_id，按该文档最高 chunk 分降序。"""
    best_by_doc: dict[uuid.UUID, float] = {}
    for hit in hits:
        best_by_doc[hit.document_id] = max(best_by_doc.get(hit.document_id, 0.0), hit.score)
    return sorted(best_by_doc.keys(), key=lambda doc_id: best_by_doc[doc_id], reverse=True)


def truncate_text(text: str, max_bytes: int) -> tuple[str, bool]:
    encoded = text.encode("utf-8")
    if len(encoded) <= max_bytes:
        return text, False
    truncated = encoded[:max_bytes].decode("utf-8", errors="ignore")
    return truncated, True


def _guard_knowledge_base(kb: KnowledgeBase) -> None:
    if kb.status == KnowledgeBaseStatus.DISABLED:
        raise AppError(ErrorCode.FORBIDDEN, "Knowledge base disabled", status_code=403)
    if kb.status == KnowledgeBaseStatus.REBUILDING:
        raise AppError(
            ErrorCode.KNOWLEDGE_BASE_UNAVAILABLE,
            "知识库正在重建索引，请稍后重试",
            status_code=503,
            details={"knowledge_base_id": str(kb.id), "status": kb.status.value},
        )
    if kb.status != KnowledgeBaseStatus.READY:
        raise AppError(
            ErrorCode.KNOWLEDGE_BASE_UNAVAILABLE,
            "知识库暂不可用",
            status_code=503,
            details={"knowledge_base_id": str(kb.id), "status": kb.status.value},
        )


async def retrieve_chunks(
    session: AsyncSession,
    kb: KnowledgeBase,
    request: RetrieveRequest,
    *,
    settings: Settings,
    http_client: httpx.AsyncClient,
    qdrant_client: AsyncQdrantClient,
    trace_id: str,
) -> RetrieveResponse:
    started = time.perf_counter()
    _guard_knowledge_base(kb)
    system_config = await load_system_config(session)
    effective = resolve_effective_config(
        system_config,
        kb.config_overrides,
        request_overrides={
            k: v
            for k, v in {
                "top_k": request.top_k,
                "rerank_top_n": request.rerank_top_n,
            }.items()
            if v is not None
        },
    )
    top_k = effective.top_k
    rerank_top_n = effective.rerank_top_n

    factory = ProviderFactory.from_config(system_config, kb, http_client, qdrant_client)
    embedder = factory.embedding()
    reranker = factory.rerank()
    vector_store = factory.vector_store()

    embed_vendor = str((system_config.embedding_config or {}).get("vendor") or "unknown")
    try:
        query_vector = (await embedder.embed([request.query], purpose="query"))[0]
    except Exception as exc:
        raise embedding_failure_from_exception(embed_vendor, exc) from exc
    hits: list[ScoredPoint] = await vector_store.search(kb.qdrant_collection, query_vector, top_k)

    if not hits:
        latency_ms = int((time.perf_counter() - started) * 1000)
        return RetrieveResponse(
            query=request.query,
            knowledge_base_id=kb.id,
            knowledge_base_name=kb.name,
            parameters=RetrieveParameters(top_k=top_k, rerank_top_n=rerank_top_n),
            chunks=[],
            document_ids=[],
            meta=RetrieveMeta(
                total_chunks_searched=0,
                total_chunks_reranked=0,
                total_documents_matched=0,
                latency_ms=latency_ms,
                trace_id=trace_id,
            ),
        )

    doc_ids = {uuid.UUID(str(hit.payload["document_id"])) for hit in hits}
    documents = {
        doc.id: doc
        for doc in (
            await session.scalars(select(Document).where(Document.id.in_(doc_ids)))
        ).all()
    }
    fulltext_cache: dict[uuid.UUID, str] = {}
    chunk_texts: list[str] = []
    hit_meta: list[tuple[ScoredPoint, str]] = []

    for hit in hits:
        doc_id = uuid.UUID(str(hit.payload["document_id"]))
        doc = documents.get(doc_id)
        if doc is None or not doc.fulltext_path:
            chunk_texts.append("")
            hit_meta.append((hit, ""))
            continue
        if doc_id not in fulltext_cache:
            fulltext_cache[doc_id] = Path(doc.fulltext_path).read_text(encoding="utf-8")
        fulltext = fulltext_cache[doc_id]
        start = int(hit.payload.get("char_start", 0))
        end = int(hit.payload.get("char_end", len(fulltext)))
        text = fulltext[start:end]
        chunk_texts.append(text)
        hit_meta.append((hit, text))

    rerank_cfg = effective.rerank_config
    vendor = str(rerank_cfg.get("vendor") or "unknown")
    max_documents = resolve_max_documents_for_config(rerank_cfg)
    doc_count = len(chunk_texts)
    if doc_count > max_documents:
        raise rerank_document_limit_error(vendor, doc_count, max_documents)

    try:
        ranked_indices = await reranker.rerank(request.query, chunk_texts, rerank_top_n)
    except Exception as exc:
        raise rerank_failure_from_exception(vendor, exc) from exc
    ranked_hits: list[RankedChunkHit] = []
    for index, score in ranked_indices:
        hit, text = hit_meta[index]
        payload = hit.payload
        ranked_hits.append(
            RankedChunkHit(
                document_id=uuid.UUID(str(payload["document_id"])),
                chunk_id=uuid.UUID(str(payload.get("chunk_id", hit.id))),
                score=score,
                char_start=int(payload.get("char_start", 0)),
                char_end=int(payload.get("char_end", 0)),
                structure_path=str(payload.get("structure_path", "")),
                text=text,
            )
        )

    response_chunks: list[RetrievedChunkOut] = []
    for hit in ranked_hits:
        doc = documents.get(hit.document_id)
        if doc is None:
            continue
        response_chunks.append(
            RetrievedChunkOut(
                chunk_id=hit.chunk_id,
                document_id=hit.document_id,
                filename=doc.filename,
                relative_path=doc.relative_path,
                score=hit.score,
                char_start=hit.char_start,
                char_end=hit.char_end,
                structure_path=hit.structure_path,
                text=hit.text,
            )
        )

    document_ids = dedupe_document_ids_by_max_score(ranked_hits)
    latency_ms = int((time.perf_counter() - started) * 1000)
    return RetrieveResponse(
        query=request.query,
        knowledge_base_id=kb.id,
        knowledge_base_name=kb.name,
        parameters=RetrieveParameters(top_k=top_k, rerank_top_n=rerank_top_n),
        chunks=response_chunks,
        document_ids=document_ids,
        meta=RetrieveMeta(
            total_chunks_searched=len(hits),
            total_chunks_reranked=len(ranked_hits),
            total_documents_matched=len(document_ids),
            latency_ms=latency_ms,
            trace_id=trace_id,
        ),
    )
