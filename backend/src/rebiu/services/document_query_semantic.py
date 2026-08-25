# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Admin 文档语义检索：Qdrant 分块聚合，无 rerank。"""

import asyncio
import uuid
from dataclasses import dataclass
from pathlib import Path

import httpx
from qdrant_client import AsyncQdrantClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.db.models import Document, KnowledgeBase
from rebiu.db.models.enums import DocumentStatus
from rebiu.providers.base import ScoredPoint
from rebiu.providers.vector.qdrant import QdrantVectorStore
from rebiu.schemas.document_query import SemanticStatus
from rebiu.services.document_query_merge import SemanticChunkDetail, SemanticTierHit
from rebiu.services.providers_factory import build_embedding_provider, load_system_config
from rebiu.services.retrieval import aggregate_documents_by_max_score

SEMANTIC_CHUNK_LIMIT = 80
SEMANTIC_DOC_LIMIT = 20
SEMANTIC_TIMEOUT_S = 2.5
SNIPPET_MAX_LEN = 200


def _semantic_limits(system_config) -> tuple[float, int, int]:
    timeout = float(getattr(system_config, "admin_semantic_timeout_s", SEMANTIC_TIMEOUT_S) or SEMANTIC_TIMEOUT_S)
    chunk_limit = int(getattr(system_config, "admin_semantic_chunk_limit", SEMANTIC_CHUNK_LIMIT) or SEMANTIC_CHUNK_LIMIT)
    doc_limit = int(getattr(system_config, "admin_semantic_doc_limit", SEMANTIC_DOC_LIMIT) or SEMANTIC_DOC_LIMIT)
    return timeout, chunk_limit, doc_limit


@dataclass
class SemanticSearchOutcome:
    hits: list[SemanticTierHit]
    status: SemanticStatus
    warnings: list[str]


def _snippet(text: str, max_len: int = SNIPPET_MAX_LEN) -> str:
    if len(text) <= max_len:
        return text
    return text[: max_len - 3] + "..."


def _hits_to_ranked(hits: list[ScoredPoint]) -> list:
    from rebiu.services.retrieval import RankedChunkHit

    ranked: list[RankedChunkHit] = []
    for hit in hits:
        payload = hit.payload
        ranked.append(
            RankedChunkHit(
                document_id=uuid.UUID(str(payload["document_id"])),
                chunk_id=uuid.UUID(str(payload.get("chunk_id", hit.id))),
                score=float(hit.score),
                char_start=int(payload.get("char_start", 0)),
                char_end=int(payload.get("char_end", 0)),
                structure_path=str(payload.get("structure_path", "")),
                text="",
            )
        )
    return ranked


async def _load_semantic_excerpt(
    doc: Document,
    char_start: int,
    char_end: int,
    *,
    max_len: int | None = SNIPPET_MAX_LEN,
) -> tuple[str, bool]:
    if not doc.fulltext_path:
        return "", False
    try:
        fulltext = Path(doc.fulltext_path).read_text(encoding="utf-8")
    except OSError:
        return "", False
    end = char_end if char_end > char_start else len(fulltext)
    excerpt = fulltext[char_start:end].strip()
    if max_len is not None and len(excerpt) > max_len:
        excerpt = _snippet(excerpt, max_len)
    return excerpt, True


async def _load_semantic_snippet(doc: Document, char_start: int, char_end: int) -> tuple[str, bool]:
    return await _load_semantic_excerpt(doc, char_start, char_end, max_len=SNIPPET_MAX_LEN)


async def run_semantic_document_search(
    session: AsyncSession,
    kb: KnowledgeBase,
    *,
    query: str,
    http_client: httpx.AsyncClient,
    qdrant_client: AsyncQdrantClient,
    allowed_document_ids: set[uuid.UUID] | None = None,
) -> SemanticSearchOutcome:
    if not kb.qdrant_collection:
        return SemanticSearchOutcome([], SemanticStatus.UNAVAILABLE, ["semantic_unavailable"])

    vector_store = QdrantVectorStore(qdrant_client)
    try:
        exists = await qdrant_client.collection_exists(kb.qdrant_collection)
    except Exception:
        return SemanticSearchOutcome([], SemanticStatus.UNAVAILABLE, ["semantic_unavailable"])
    if not exists:
        return SemanticSearchOutcome([], SemanticStatus.UNAVAILABLE, ["semantic_unavailable"])

    system_config = await load_system_config(session)
    embedder = build_embedding_provider(system_config, http_client)
    semantic_timeout, semantic_chunk_limit, semantic_doc_limit = _semantic_limits(system_config)

    async def _search() -> list[ScoredPoint]:
        query_vector = (await embedder.embed([query], purpose="query"))[0]
        return await vector_store.search(
            kb.qdrant_collection,
            query_vector,
            semantic_chunk_limit,
            timeout=semantic_timeout,
        )

    try:
        raw_hits = await asyncio.wait_for(_search(), timeout=semantic_timeout)
        status = SemanticStatus.OK
        warnings: list[str] = []
    except asyncio.TimeoutError:
        return SemanticSearchOutcome([], SemanticStatus.DEGRADED, ["semantic_degraded"])
    except Exception:
        return SemanticSearchOutcome([], SemanticStatus.DEGRADED, ["semantic_degraded"])

    if not raw_hits:
        return SemanticSearchOutcome([], status, warnings)

    if allowed_document_ids is not None:
        raw_hits = [
            hit
            for hit in raw_hits
            if uuid.UUID(str(hit.payload.get("document_id"))) in allowed_document_ids
        ]

    ranked = _hits_to_ranked(raw_hits)
    aggregated = aggregate_documents_by_max_score(ranked, semantic_doc_limit)
    doc_ids = {document_id for document_id, _, _ in aggregated}
    documents = {
        doc.id: doc
        for doc in (
            await session.scalars(select(Document).where(Document.id.in_(doc_ids)))
        ).all()
        if doc.status == DocumentStatus.READY
    }

    semantic_hits: list[SemanticTierHit] = []
    for document_id, doc_score, chunks in aggregated:
        doc = documents.get(document_id)
        if doc is None:
            continue
        sorted_chunks = sorted(chunks, key=lambda chunk: chunk.score, reverse=True)
        chunk_details: list[SemanticChunkDetail] = []
        for chunk in sorted_chunks:
            text, indexed = await _load_semantic_excerpt(
                doc,
                chunk.char_start,
                chunk.char_end,
                max_len=4000,
            )
            if not text:
                continue
            chunk_details.append(
                SemanticChunkDetail(
                    score=float(chunk.score),
                    text=text,
                    char_start=int(chunk.char_start),
                    char_end=int(chunk.char_end),
                )
            )
        if not chunk_details:
            continue
        best = chunk_details[0]
        semantic_hits.append(
            SemanticTierHit(
                document_id=document_id,
                document=doc,
                semantic_score=doc_score,
                semantic_snippet=_snippet(best.text, SNIPPET_MAX_LEN),
                semantic_indexed=True,
                semantic_chunks=chunk_details,
            )
        )

    return SemanticSearchOutcome(semantic_hits, status, warnings)
