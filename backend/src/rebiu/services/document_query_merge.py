# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Keyword / 语义 / 筛选结果 tier 合并、去重与分页。"""

import uuid
from dataclasses import dataclass
from datetime import datetime

from rebiu.db.models import Document
from rebiu.schemas.document_query import (
    DocumentQueryResultItem,
    DocumentQuerySemanticChunk,
    DocumentQuerySort,
    DocumentQuerySortOrder,
)
from rebiu.services.document_query_keyword import KeywordTierHit


@dataclass
class SemanticChunkDetail:
    score: float
    text: str
    char_start: int
    char_end: int


@dataclass
class SemanticTierHit:
    document_id: uuid.UUID
    document: Document | None
    semantic_score: float
    semantic_snippet: str
    semantic_indexed: bool
    semantic_chunks: list[SemanticChunkDetail]


@dataclass
class MergedQueryRow:
    document: Document
    match_tier: int
    match_sources: list[str]
    semantic_snippet: str | None
    semantic_score: float | None
    semantic_indexed: bool
    semantic_chunks: list[SemanticChunkDetail]


def merge_keyword_and_semantic(
    keyword_hits: list[KeywordTierHit],
    semantic_hits: list[SemanticTierHit],
) -> list[MergedQueryRow]:
    by_id: dict[uuid.UUID, MergedQueryRow] = {}

    for hit in keyword_hits:
        doc = hit.document
        by_id[doc.id] = MergedQueryRow(
            document=doc,
            match_tier=hit.match_tier,
            match_sources=list(hit.match_sources),
            semantic_snippet=None,
            semantic_score=None,
            semantic_indexed=bool(doc.fulltext_path),
            semantic_chunks=[],
        )

    for hit in semantic_hits:
        doc = hit.document
        if doc is None:
            continue
        existing = by_id.get(hit.document_id)
        if existing is not None:
            if existing.match_tier <= 2:
                existing.semantic_snippet = hit.semantic_snippet
                existing.semantic_score = hit.semantic_score
                existing.semantic_indexed = hit.semantic_indexed
                existing.semantic_chunks = list(hit.semantic_chunks)
                if "semantic" not in existing.match_sources:
                    existing.match_sources.append("semantic")
            continue
        by_id[hit.document_id] = MergedQueryRow(
            document=doc,
            match_tier=3,
            match_sources=["semantic"],
            semantic_snippet=hit.semantic_snippet,
            semantic_score=hit.semantic_score,
            semantic_indexed=hit.semantic_indexed,
            semantic_chunks=list(hit.semantic_chunks),
        )

    merged = list(by_id.values())
    merged.sort(key=lambda row: (row.match_tier, row.document.filename.lower()))
    return merged


def sort_within_tiers(
    rows: list[MergedQueryRow],
    *,
    sort: DocumentQuerySort,
    sort_order: DocumentQuerySortOrder,
) -> list[MergedQueryRow]:
    if sort == DocumentQuerySort.RELEVANCE:
        return rows

    reverse = sort_order == DocumentQuerySortOrder.DESC

    def sort_key(row: MergedQueryRow) -> tuple:
        doc = row.document
        if sort == DocumentQuerySort.FILENAME:
            value: str | int | datetime = doc.filename.lower()
        elif sort == DocumentQuerySort.RELATIVE_PATH:
            value = doc.relative_path.lower()
        elif sort == DocumentQuerySort.FILE_SIZE_BYTES:
            value = doc.file_size_bytes
        elif sort == DocumentQuerySort.UPDATED_AT:
            value = doc.updated_at
        else:
            value = doc.filename.lower()
        return (row.match_tier, value)

    grouped: dict[int, list[MergedQueryRow]] = {}
    for row in rows:
        grouped.setdefault(row.match_tier, []).append(row)

    ordered: list[MergedQueryRow] = []
    for tier in sorted(grouped.keys()):
        tier_rows = grouped[tier]
        tier_rows.sort(key=lambda row: sort_key(row)[1], reverse=reverse)
        ordered.extend(tier_rows)
    return ordered


def paginate_merged_rows(
    rows: list[MergedQueryRow],
    *,
    page: int,
    page_size: int,
) -> tuple[list[MergedQueryRow], int]:
    total = len(rows)
    offset = max(page - 1, 0) * page_size
    return rows[offset : offset + page_size], total


def merged_row_to_item(row: MergedQueryRow) -> DocumentQueryResultItem:
    doc = row.document
    return DocumentQueryResultItem(
        id=doc.id,
        filename=doc.filename,
        relative_path=doc.relative_path,
        status=doc.status,
        mime_type=doc.mime_type,
        file_size_bytes=doc.file_size_bytes,
        updated_at=doc.updated_at,
        match_tier=row.match_tier,
        match_sources=row.match_sources,
        semantic_snippet=row.semantic_snippet,
        semantic_score=row.semantic_score,
        semantic_indexed=row.semantic_indexed,
        semantic_chunks=[
            DocumentQuerySemanticChunk(
                score=chunk.score,
                text=chunk.text,
                char_start=chunk.char_start,
                char_end=chunk.char_end,
            )
            for chunk in row.semantic_chunks
        ],
    )


def document_to_filter_item(
    doc: Document,
    *,
    match_tier: int = 0,
    match_sources: list[str] | None = None,
) -> DocumentQueryResultItem:
    return DocumentQueryResultItem(
        id=doc.id,
        filename=doc.filename,
        relative_path=doc.relative_path,
        status=doc.status,
        mime_type=doc.mime_type,
        file_size_bytes=doc.file_size_bytes,
        updated_at=doc.updated_at,
        match_tier=match_tier,
        match_sources=match_sources or ["filter"],
        semantic_snippet=None,
        semantic_score=None,
        semantic_indexed=bool(doc.fulltext_path),
    )


def sql_sort_column(sort: DocumentQuerySort):
    from rebiu.db.models import Document

    mapping = {
        DocumentQuerySort.FILENAME: Document.filename,
        DocumentQuerySort.RELATIVE_PATH: Document.relative_path,
        DocumentQuerySort.FILE_SIZE_BYTES: Document.file_size_bytes,
        DocumentQuerySort.UPDATED_AT: Document.updated_at,
    }
    return mapping.get(sort, Document.updated_at)
