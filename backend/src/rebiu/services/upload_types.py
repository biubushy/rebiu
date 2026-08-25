# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
上传文件类型与 MinerU model_version 自动选择（后端硬编码，不可配置）。
"""

from __future__ import annotations

import mimetypes
from pathlib import Path

# 默认允许的上传扩展名（与 MinerU 精准解析 API 对齐）
SUPPORTED_EXTENSIONS = frozenset(
    {
        ".pdf",
        ".doc",
        ".docx",
        ".ppt",
        ".pptx",
        ".xls",
        ".xlsx",
        ".png",
        ".jpg",
        ".jpeg",
        ".jp2",
        ".webp",
        ".gif",
        ".bmp",
        ".html",
        ".htm",
        ".txt",
        ".md",
    }
)

LEGACY_OFFICE_EXTENSIONS = frozenset({".doc", ".ppt", ".xls"})

# 原文预览大文件分级（字节）
PREVIEW_SIZE_WARN_BYTES = 50 * 1024 * 1024
PREVIEW_SIZE_MAX_BYTES = 100 * 1024 * 1024

PLAIN_TEXT_EXTENSIONS = frozenset({".txt", ".md"})
FOLDER_PLACEHOLDER_FILENAMES = frozenset({".keep", ".gitkeep"})


def is_folder_placeholder_filename(filename: str) -> bool:
    """空目录占位文件（不计入知识库文档数）。"""
    return Path(filename).name in FOLDER_PLACEHOLDER_FILENAMES


def is_indexable_filename(filename: str) -> bool:
    """需走解析/切片/向量流水线（非目录占位）。"""
    return is_supported_filename(filename) and not is_folder_placeholder_filename(filename)


HTML_EXTENSIONS = frozenset({".html", ".htm"})
VLM_EXTENSIONS = frozenset(
    {
        ".pdf",
        ".doc",
        ".docx",
        ".ppt",
        ".pptx",
        ".xls",
        ".xlsx",
        ".png",
        ".jpg",
        ".jpeg",
        ".jp2",
        ".webp",
        ".gif",
        ".bmp",
    }
)

EXTENSION_TO_MIME: dict[str, str] = {
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".ppt": "application/vnd.ms-powerpoint",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".xls": "application/vnd.ms-excel",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".jp2": "image/jp2",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".bmp": "image/bmp",
    ".html": "text/html",
    ".htm": "text/html",
    ".txt": "text/plain",
    ".md": "text/markdown",
}

DEFAULT_SUPPORTED_MIME_TYPES: list[str] = sorted(set(EXTENSION_TO_MIME.values()))

MINERU_MODEL_VLM = "vlm"
MINERU_MODEL_HTML = "MinerU-HTML"


def file_extension(filename: str) -> str:
    return Path(filename).suffix.lower()


def is_supported_filename(filename: str) -> bool:
    if is_folder_placeholder_filename(filename):
        return True
    return file_extension(filename) in SUPPORTED_EXTENSIONS


def is_plain_text_filename(filename: str) -> bool:
    return file_extension(filename) in PLAIN_TEXT_EXTENSIONS


def requires_mineru(filename: str) -> bool:
    return (
        is_supported_filename(filename)
        and not is_plain_text_filename(filename)
        and not is_folder_placeholder_filename(filename)
    )


def resolve_mime_type(filename: str, content_type: str | None = None) -> str:
    """优先按扩展名映射 MIME，避免浏览器 Content-Type 不准确。"""
    if is_folder_placeholder_filename(filename):
        return "text/plain"
    ext = file_extension(filename)
    if ext in EXTENSION_TO_MIME:
        return EXTENSION_TO_MIME[ext]
    if content_type and content_type != "application/octet-stream":
        return content_type
    guessed, _ = mimetypes.guess_type(filename)
    return guessed or "application/octet-stream"


def upload_allowed(filename: str, supported_mimes: list[str]) -> bool:
    if not is_supported_filename(filename):
        return False
    return resolve_mime_type(filename) in supported_mimes


def resolve_mineru_model_version(filename: str) -> str:
    """
    按文件扩展名选择 MinerU model_version（不可通过配置覆盖）。

    - PDF/Office/图片 → vlm
    - HTML → MinerU-HTML
    """
    ext = file_extension(filename)
    if ext in HTML_EXTENSIONS:
        return MINERU_MODEL_HTML
    if ext in VLM_EXTENSIONS:
        return MINERU_MODEL_VLM
    raise ValueError(f"Extension {ext!r} is not handled by MinerU parser")


def resolve_size_tier(
    file_size_bytes: int,
    *,
    warn_bytes: int | None = None,
    max_bytes: int | None = None,
) -> str:
    """返回 normal | warn | download_only。"""
    max_b = max_bytes if max_bytes is not None else PREVIEW_SIZE_MAX_BYTES
    warn_b = warn_bytes if warn_bytes is not None else PREVIEW_SIZE_WARN_BYTES
    if file_size_bytes > max_b:
        return "download_only"
    if file_size_bytes > warn_b:
        return "warn"
    return "normal"


def resolve_preview_mode(
    ext: str,
    file_size_bytes: int,
    *,
    max_bytes: int | None = None,
) -> str:
    """
    按扩展名与文件大小解析原文预览模式。

    >100MB 强制 download_only；否则按预览模式路由表。
    """
    max_b = max_bytes if max_bytes is not None else PREVIEW_SIZE_MAX_BYTES
    if file_size_bytes > max_b:
        return "download_only"
    if ext in LEGACY_OFFICE_EXTENSIONS:
        return "converted_pdf"
    if ext in HTML_EXTENSIONS:
        return "html_sandbox"
    if ext in SUPPORTED_EXTENSIONS:
        return "direct"
    return "download_only"


def is_legacy_office_extension(ext: str) -> bool:
    return ext in LEGACY_OFFICE_EXTENSIONS
