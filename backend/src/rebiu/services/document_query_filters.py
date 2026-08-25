# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""文档查询 SQL 筛选与 path_prefix 子句。"""

from sqlalchemy import ColumnElement, and_, or_

from rebiu.db.models import Document
from rebiu.schemas.document_query import DocumentQueryFilters
from rebiu.services.path_utils import escape_like_pattern, normalize_path
from rebiu.services.path_utils import PathValidationError


def filters_are_active(filters: DocumentQueryFilters | None) -> bool:
    if filters is None:
        return False
    if filters.status:
        return True
    if filters.mime_types:
        return True
    if filters.updated_from is not None or filters.updated_to is not None:
        return True
    if filters.created_from is not None or filters.created_to is not None:
        return True
    if filters.file_size_min is not None or filters.file_size_max is not None:
        return True
    return False


def apply_document_query_filters(
    filters: DocumentQueryFilters | None,
) -> list[ColumnElement[bool]]:
    if filters is None:
        return []
    clauses: list[ColumnElement[bool]] = []
    if filters.status:
        clauses.append(Document.status.in_(filters.status))
    if filters.mime_types:
        clauses.append(Document.mime_type.in_(filters.mime_types))
    if filters.updated_from is not None:
        clauses.append(Document.updated_at >= filters.updated_from)
    if filters.updated_to is not None:
        clauses.append(Document.updated_at <= filters.updated_to)
    if filters.created_from is not None:
        clauses.append(Document.created_at >= filters.created_from)
    if filters.created_to is not None:
        clauses.append(Document.created_at <= filters.created_to)
    if filters.file_size_min is not None:
        clauses.append(Document.file_size_bytes >= filters.file_size_min)
    if filters.file_size_max is not None:
        clauses.append(Document.file_size_bytes <= filters.file_size_max)
    return clauses


def path_prefix_clause(path_prefix: str | None, *, limit_to_subtree: bool) -> ColumnElement[bool] | None:
    if not limit_to_subtree or not path_prefix or not path_prefix.strip():
        return None
    try:
        normalized = normalize_path(path_prefix)
    except PathValidationError:
        raise
    if not normalized:
        return None
    return or_(
        Document.relative_path == normalized,
        Document.relative_path.startswith(normalized + "/"),
    )


def keyword_like_clause(keyword: str) -> ColumnElement[bool]:
    pattern = f"%{escape_like_pattern(keyword)}%"
    return or_(
        Document.filename.like(pattern, escape="\\"),
        Document.relative_path.like(pattern, escape="\\"),
    )


def combine_where(*parts: ColumnElement[bool] | None) -> ColumnElement[bool] | None:
    active = [part for part in parts if part is not None]
    if not active:
        return None
    return and_(*active)
