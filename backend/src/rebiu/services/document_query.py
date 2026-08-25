# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Admin 文档统一查询编排：keyword tier、语义、筛选、合并分页。"""

import uuid

import httpx
from qdrant_client import AsyncQdrantClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.config import Settings
from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.db.models import Document, KnowledgeBase
from rebiu.schemas.document_query import (
    DocumentQueryRequest,
    DocumentQueryResponse,
    DocumentQuerySearchMode,
    DocumentQuerySort,
    DocumentQuerySortOrder,
    SemanticStatus,
)
from rebiu.services.document_query_filters import (
    apply_document_query_filters,
    combine_where,
    filters_are_active,
    keyword_like_clause,
    path_prefix_clause,
)
from rebiu.services.document_query_keyword import KEYWORD_CANDIDATE_CAP, build_keyword_hits
from rebiu.services.document_query_merge import (
    document_to_filter_item,
    merge_keyword_and_semantic,
    merged_row_to_item,
    paginate_merged_rows,
    sort_within_tiers,
    sql_sort_column,
)
from rebiu.services.document_query_semantic import run_semantic_document_search
from rebiu.services.path_utils import PathValidationError


def _normalized_filters(body: DocumentQueryRequest):
    return body.filters or None


def _assert_query_active(body: DocumentQueryRequest) -> None:
    if body.q:
        return
    if filters_are_active(_normalized_filters(body)):
        return
    raise AppError(
        ErrorCode.QUERY_REQUIRED,
        "At least one of q or filters is required",
        status_code=400,
    )


async def _filter_only_query(
    session: AsyncSession,
    kb_id: uuid.UUID,
    body: DocumentQueryRequest,
) -> DocumentQueryResponse:
    filters = _normalized_filters(body)
    try:
        prefix = path_prefix_clause(body.path_prefix, limit_to_subtree=body.limit_to_subtree)
    except PathValidationError as exc:
        raise AppError(ErrorCode.VALIDATION_ERROR, str(exc), status_code=400) from exc

    base = select(Document).where(Document.knowledge_base_id == kb_id)
    where = combine_where(
        prefix,
        *apply_document_query_filters(filters),
    )
    if where is not None:
        base = base.where(where)

    total = await session.scalar(select(func.count()).select_from(base.subquery())) or 0

    sort_col = sql_sort_column(
        body.sort if body.sort != DocumentQuerySort.RELEVANCE else DocumentQuerySort.UPDATED_AT
    )
    order = sort_col.asc() if body.sort_order == DocumentQuerySortOrder.ASC else sort_col.desc()
    offset = max(body.page - 1, 0) * body.page_size
    documents = list((await session.scalars(base.order_by(order).offset(offset).limit(body.page_size))).all())

    return DocumentQueryResponse(
        items=[document_to_filter_item(doc) for doc in documents],
        total=int(total),
        page=body.page,
        page_size=body.page_size,
        semantic_status=SemanticStatus.SKIPPED,
        warnings=[],
    )


async def _filtered_document_ids(
    session: AsyncSession,
    kb_id: uuid.UUID,
    body: DocumentQueryRequest,
) -> set[uuid.UUID] | None:
    """path / filters 约束下的文档 id；无约束时返回 None（语义检索不 post-filter）。"""
    filters = _normalized_filters(body)
    try:
        prefix = path_prefix_clause(body.path_prefix, limit_to_subtree=body.limit_to_subtree)
    except PathValidationError as exc:
        raise AppError(ErrorCode.VALIDATION_ERROR, str(exc), status_code=400) from exc

    if prefix is None and not filters_are_active(filters):
        return None

    base = select(Document.id).where(Document.knowledge_base_id == kb_id)
    where = combine_where(prefix, *apply_document_query_filters(filters))
    if where is not None:
        base = base.where(where)
    ids = list((await session.scalars(base.limit(10_000))).all())
    return set(ids)


async def _keyword_only_query(
    session: AsyncSession,
    kb: KnowledgeBase,
    body: DocumentQueryRequest,
) -> DocumentQueryResponse:
    keyword = body.q or ""
    filters = _normalized_filters(body)
    try:
        prefix = path_prefix_clause(body.path_prefix, limit_to_subtree=body.limit_to_subtree)
    except PathValidationError as exc:
        raise AppError(ErrorCode.VALIDATION_ERROR, str(exc), status_code=400) from exc

    base = select(Document).where(Document.knowledge_base_id == kb.id)
    where = combine_where(prefix, keyword_like_clause(keyword), *apply_document_query_filters(filters))
    if where is not None:
        base = base.where(where)

    documents = list(
        (await session.scalars(base.order_by(Document.filename.asc()).limit(KEYWORD_CANDIDATE_CAP))).all()
    )
    keyword_hits = build_keyword_hits(documents, keyword)
    merged = merge_keyword_and_semantic(keyword_hits, [])
    merged = sort_within_tiers(merged, sort=body.sort, sort_order=body.sort_order)
    page_rows, total = paginate_merged_rows(merged, page=body.page, page_size=body.page_size)

    return DocumentQueryResponse(
        items=[merged_row_to_item(row) for row in page_rows],
        total=total,
        page=body.page,
        page_size=body.page_size,
        semantic_status=SemanticStatus.SKIPPED,
        warnings=[],
    )


async def _semantic_only_query(
    session: AsyncSession,
    kb: KnowledgeBase,
    body: DocumentQueryRequest,
    *,
    http_client: httpx.AsyncClient,
    qdrant_client: AsyncQdrantClient,
) -> DocumentQueryResponse:
    keyword = body.q or ""
    allowed_ids = await _filtered_document_ids(session, kb.id, body)

    semantic = await run_semantic_document_search(
        session,
        kb,
        query=keyword,
        http_client=http_client,
        qdrant_client=qdrant_client,
        allowed_document_ids=allowed_ids,
    )

    merged = merge_keyword_and_semantic([], semantic.hits)
    merged = sort_within_tiers(merged, sort=body.sort, sort_order=body.sort_order)
    page_rows, total = paginate_merged_rows(merged, page=body.page, page_size=body.page_size)

    return DocumentQueryResponse(
        items=[merged_row_to_item(row) for row in page_rows],
        total=total,
        page=body.page,
        page_size=body.page_size,
        semantic_status=semantic.status,
        warnings=semantic.warnings,
    )


async def _keyword_semantic_query(
    session: AsyncSession,
    kb: KnowledgeBase,
    body: DocumentQueryRequest,
    *,
    http_client: httpx.AsyncClient,
    qdrant_client: AsyncQdrantClient,
) -> DocumentQueryResponse:
    if body.search_mode == DocumentQuerySearchMode.SEMANTIC:
        return await _semantic_only_query(
            session,
            kb,
            body,
            http_client=http_client,
            qdrant_client=qdrant_client,
        )
    return await _keyword_only_query(session, kb, body)


async def query_documents(
    session: AsyncSession,
    kb: KnowledgeBase,
    body: DocumentQueryRequest,
    *,
    http_client: httpx.AsyncClient,
    qdrant_client: AsyncQdrantClient,
    settings: Settings | None = None,
) -> DocumentQueryResponse:
    _ = settings
    _assert_query_active(body)
    if not body.q:
        return await _filter_only_query(session, kb.id, body)
    return await _keyword_semantic_query(
        session,
        kb,
        body,
        http_client=http_client,
        qdrant_client=qdrant_client,
    )
