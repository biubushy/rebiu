# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""知识库虚拟目录 browse / search（应用层路径聚合）。"""

import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.db.models import Document, KnowledgeBase
from rebiu.db.models.enums import DocumentStatus
from rebiu.schemas.browse import BrowseOut, FolderEntry, SearchItemOut, SearchOut
from rebiu.schemas.document import DocumentOut
from rebiu.services.path_utils import escape_like_pattern, join_path, normalize_path
from rebiu.services.path_utils import PathValidationError
from rebiu.services.upload_types import is_folder_placeholder_filename


def _is_folder_placeholder(doc: Document) -> bool:
    return is_folder_placeholder_filename(doc.filename)


def _remainder_under(relative_path: str, browse_path: str) -> str | None:
    """browse_path 下相对路径；不在子树内则 None。"""
    if not browse_path:
        return relative_path
    prefix = browse_path + "/"
    if relative_path.startswith(prefix):
        return relative_path[len(prefix) :]
    return None


def _subtree_match(relative_path: str, folder_path: str) -> bool:
    if relative_path == folder_path:
        return True
    return relative_path.startswith(folder_path + "/")


def aggregate_browse(documents: list[Document], browse_path: str) -> tuple[list[FolderEntry], list[Document]]:
    """从 kb 内文档列表聚合当前层 folders + 直接 files。"""
    folder_names: set[str] = set()
    direct_files: list[Document] = []

    for doc in documents:
        remainder = _remainder_under(doc.relative_path, browse_path)
        if remainder is None:
            continue
        if "/" not in remainder:
            if _is_folder_placeholder(doc):
                continue
            direct_files.append(doc)
        else:
            folder_names.add(remainder.split("/", 1)[0])

    folders: list[FolderEntry] = []
    for name in sorted(folder_names):
        folder_path = join_path(browse_path, name)
        doc_count = 0
        ready_count = 0
        for doc in documents:
            if not _subtree_match(doc.relative_path, folder_path):
                continue
            if _is_folder_placeholder(doc):
                continue
            doc_count += 1
            if doc.status == DocumentStatus.READY:
                ready_count += 1
        folders.append(
            FolderEntry(
                name=name,
                path=folder_path,
                document_count=doc_count,
                ready_count=ready_count,
            )
        )

    direct_files.sort(key=lambda d: d.filename.lower())
    return folders, direct_files


def sort_browse_files(
    direct_files: list[Document],
    *,
    sort: str = "filename",
    sort_order: str = "asc",
) -> list[Document]:
    reverse = sort_order == "desc"

    def key_filename(doc: Document) -> str:
        return doc.filename.lower()

    if sort == "file_size_bytes":
        return sorted(direct_files, key=lambda d: d.file_size_bytes, reverse=reverse)
    if sort == "updated_at":
        return sorted(direct_files, key=lambda d: d.updated_at, reverse=reverse)
    return sorted(direct_files, key=key_filename, reverse=reverse)


BROWSE_MAX_PAGE_SIZE = 100


def paginate_browse_files(
    direct_files: list[Document],
    *,
    page: int,
    page_size: int | None,
) -> tuple[list[Document], int, int, int]:
    """对当前层文件分页；page_size 为 None 时返回全部。"""
    files_total = len(direct_files)
    if files_total == 0:
        return [], 0, 1, 1
    if page_size is None:
        return direct_files, files_total, 1, files_total
    size = min(max(page_size, 1), BROWSE_MAX_PAGE_SIZE)
    safe_page = max(page, 1)
    start = (safe_page - 1) * size
    return direct_files[start : start + size], files_total, safe_page, size


async def browse(
    session: AsyncSession,
    kb: KnowledgeBase,
    *,
    path: str = "",
    page: int = 1,
    page_size: int | None = None,
    sort: str = "filename",
    sort_order: str = "asc",
) -> BrowseOut:
    try:
        browse_path = normalize_path(path)
    except PathValidationError as exc:
        raise AppError(ErrorCode.VALIDATION_ERROR, str(exc), status_code=400) from exc

    documents = list(
        (
            await session.scalars(
                select(Document).where(Document.knowledge_base_id == kb.id)
            )
        ).all()
    )

    folders, direct_files = aggregate_browse(documents, browse_path)
    direct_files = sort_browse_files(direct_files, sort=sort, sort_order=sort_order)
    page_files, files_total, out_page, out_page_size = paginate_browse_files(
        direct_files,
        page=page,
        page_size=page_size,
    )
    return BrowseOut(
        path=browse_path,
        knowledge_base_id=kb.id,
        knowledge_base_name=kb.name,
        folders=folders,
        files=[DocumentOut.model_validate(doc) for doc in page_files],
        files_total=files_total,
        page=out_page,
        page_size=out_page_size,
    )


def _path_prefix_filter(prefix: str):
    normalized = normalize_path(prefix)
    if not normalized:
        return None
    return or_(
        Document.relative_path == normalized,
        Document.relative_path.startswith(normalized + "/"),
    )


async def search_documents(
    session: AsyncSession,
    kb_id: uuid.UUID,
    *,
    q: str,
    path_prefix: str = "",
    page: int = 1,
    page_size: int = 20,
) -> SearchOut:
    keyword = q.strip()
    if not keyword:
        raise AppError(ErrorCode.VALIDATION_ERROR, "q must not be empty", status_code=400)

    try:
        prefix_clause = _path_prefix_filter(path_prefix) if path_prefix.strip() else None
    except PathValidationError as exc:
        raise AppError(ErrorCode.VALIDATION_ERROR, str(exc), status_code=400) from exc

    pattern = f"%{escape_like_pattern(keyword)}%"
    query = select(Document).where(Document.knowledge_base_id == kb_id)
    query = query.where(
        or_(
            Document.filename.like(pattern, escape="\\"),
            Document.relative_path.like(pattern, escape="\\"),
        )
    )
    if prefix_clause is not None:
        query = query.where(prefix_clause)

    total = await session.scalar(select(func.count()).select_from(query.subquery())) or 0
    offset = max(page - 1, 0) * page_size
    items = list(
        (
            await session.scalars(
                query.order_by(Document.filename.asc()).offset(offset).limit(page_size)
            )
        ).all()
    )
    return SearchOut(
        items=[SearchItemOut.model_validate(doc) for doc in items],
        total=int(total),
        page=page,
        page_size=page_size,
    )
