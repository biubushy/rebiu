# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
Legacy 文档转 PDF 磁盘缓存：读写、content_hash 校验与失效。
"""

from __future__ import annotations

import json
import uuid
from datetime import UTC, datetime
from pathlib import Path

from rebiu.services.storage_layout import StorageLayout


def _pdf_path(layout: StorageLayout, doc_id: uuid.UUID) -> Path:
    return layout.preview_cache_root / f"{doc_id}.pdf"


def _meta_path(layout: StorageLayout, doc_id: uuid.UUID) -> Path:
    return layout.preview_cache_root / f"{doc_id}.meta.json"


def get_cached_pdf(layout: StorageLayout, doc_id: uuid.UUID, content_hash: str) -> Path | None:
    """命中且 hash 一致时返回缓存 PDF 路径，否则 None。"""
    pdf_path = _pdf_path(layout, doc_id)
    meta_path = _meta_path(layout, doc_id)
    if not pdf_path.is_file() or not meta_path.is_file():
        return None
    try:
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        invalidate(layout, doc_id)
        return None
    if meta.get("content_hash") != content_hash:
        invalidate(layout, doc_id)
        return None
    return pdf_path


def put_cached_pdf(
    layout: StorageLayout,
    doc_id: uuid.UUID,
    content_hash: str,
    pdf_bytes: bytes,
) -> Path:
    """写入 PDF 与 sidecar meta。"""
    layout.preview_cache_root.mkdir(parents=True, exist_ok=True)
    pdf_path = _pdf_path(layout, doc_id)
    meta_path = _meta_path(layout, doc_id)
    pdf_path.write_bytes(pdf_bytes)
    meta_path.write_text(
        json.dumps(
            {
                "content_hash": content_hash,
                "created_at": datetime.now(UTC).isoformat(),
            },
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    return pdf_path


def invalidate(layout: StorageLayout, doc_id: uuid.UUID) -> None:
    """删除指定文档的转换缓存。"""
    for path in (_pdf_path(layout, doc_id), _meta_path(layout, doc_id)):
        if path.is_file():
            path.unlink()
