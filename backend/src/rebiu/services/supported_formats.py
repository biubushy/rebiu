# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
上传格式白名单：扩展名 → MIME，及纯文本判定。
"""

from __future__ import annotations

import mimetypes
from pathlib import Path

# 扩展名（小写，不含点）→ MIME
EXTENSION_TO_MIME: dict[str, str] = {
    "pdf": "application/pdf",
    "dot": "application/msword",
    "doc": "application/msword",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "ppt": "application/vnd.ms-powerpoint",
    "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "xls": "application/vnd.ms-excel",
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "png": "image/png",
    "pjp": "image/pjpeg",
    "jfif": "image/jpeg",
    "jpe": "image/jpeg",
    "pjpeg": "image/pjpeg",
    "jpeg": "image/jpeg",
    "jpg": "image/jpeg",
    "webp": "image/webp",
    "gif": "image/gif",
    "bmp": "image/bmp",
    "jp2": "image/jp2",
    "html": "text/html",
    "htm": "text/html",
    "txt": "text/plain",
    "md": "text/markdown",
}

PLAIN_TEXT_MIMES = frozenset({"text/plain", "text/markdown"})

DEFAULT_SUPPORTED_MIME_TYPES: list[str] = sorted(set(EXTENSION_TO_MIME.values()))


def file_extension(filename: str) -> str:
    return Path(filename).suffix.lower().lstrip(".")


def resolve_upload_mime(filename: str, content_type: str | None) -> str:
    """优先按扩展名映射 MIME，避免浏览器 Content-Type 不准确。"""
    ext = file_extension(filename)
    if ext in EXTENSION_TO_MIME:
        return EXTENSION_TO_MIME[ext]
    if content_type and content_type not in ("application/octet-stream", "binary/octet-stream"):
        return content_type
    guessed, _ = mimetypes.guess_type(filename)
    return guessed or "application/octet-stream"


def is_plain_text_mime(mime: str) -> bool:
    return mime in PLAIN_TEXT_MIMES


def is_supported_mime(mime: str, supported: list[str]) -> bool:
    return mime in supported
