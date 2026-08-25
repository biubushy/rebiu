# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""解析 fulltext 只读预览：按 SystemConfig 限长返回。"""

from __future__ import annotations

from pathlib import Path

from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.db.models import Document, SystemConfig
from rebiu.db.models.enums import DocumentStatus
from rebiu.schemas.preview import ParsedTextOut


def _resolve_fulltext_path(doc: Document) -> Path | None:
    if doc.fulltext_path:
        path = Path(doc.fulltext_path)
        if path.is_file():
            return path
    return None


async def get_parsed_text_preview(doc: Document, system_config: SystemConfig) -> ParsedTextOut:
    """
    返回限长解析纯文本。

    有 fulltext 文件时任意非失败阶段均可预览；无 fulltext 且非 ready 时 409。
    """
    max_chars = system_config.preview_parsed_max_chars
    fulltext_path = _resolve_fulltext_path(doc)
    if fulltext_path is None:
        if doc.status != DocumentStatus.READY:
            raise AppError(
                ErrorCode.VALIDATION_ERROR,
                f"Document is not ready for parsed preview (status={doc.status.value})",
                status_code=409,
            )
        return ParsedTextOut(
            text="",
            total_chars=0,
            returned_chars=0,
            truncated=False,
            max_chars=max_chars,
        )

    text = fulltext_path.read_text(encoding="utf-8")
    total_chars = len(text)
    snippet = text[:max_chars]
    returned = len(snippet)
    return ParsedTextOut(
        text=snippet,
        total_chars=total_chars,
        returned_chars=returned,
        truncated=total_chars > max_chars,
        max_chars=max_chars,
    )
