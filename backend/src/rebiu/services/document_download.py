# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""文档原始文件下载：解析路径并返回可穿越 Docker Desktop / AV 代理的响应。"""

from __future__ import annotations

import uuid
import zlib
from collections.abc import Iterator
from pathlib import Path
from urllib.parse import quote

from fastapi.responses import Response, StreamingResponse

from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.db.models import Document
from rebiu.providers.storage.local_fs import LocalFsStorage

# 流式 gzip 分块；compresslevel=1 优先吞吐，避免大文件占满内存。
_GZIP_CHUNK_SIZE = 64 * 1024
_GZIP_COMPRESS_LEVEL = 1


def resolve_document_raw_file(
    storage: LocalFsStorage,
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
) -> Path:
    """定位文档原始文件；不存在时抛出 404。"""
    raw_dir = storage.layout.raw_root / str(kb_id) / str(doc_id)
    raw_files = list(raw_dir.glob("*"))
    if not raw_files:
        raise AppError(ErrorCode.NOT_FOUND, "Original file not found", status_code=404)
    return raw_files[0]


def _attachment_disposition(filename: str) -> str:
    """attachment 头：ASCII fallback + RFC5987 filename*，便于各浏览器与 axios blob 解析。"""
    name = filename.strip() or "download"
    try:
        name.encode("ascii")
        return f'attachment; filename="{name.replace(chr(34), "")}"'
    except UnicodeEncodeError:
        suffix = Path(name).suffix or ""
        encoded = quote(name)
        return f'attachment; filename="download{suffix}"; filename*=UTF-8\'\'{encoded}'


def _gzip_file_iter(path: Path) -> Iterator[bytes]:
    """以 gzip 包装文件字节流，避免原始 ZIP/Office 魔数在部分代理上卡死。"""
    compressor = zlib.compressobj(
        _GZIP_COMPRESS_LEVEL,
        zlib.DEFLATED,
        zlib.MAX_WBITS | 16,
    )
    with path.open("rb") as src:
        while True:
            chunk = src.read(_GZIP_CHUNK_SIZE)
            if not chunk:
                break
            out = compressor.compress(chunk)
            if out:
                yield out
        tail = compressor.flush()
        if tail:
            yield tail


def build_gzip_file_response(
    path: Path,
    *,
    media_type: str,
    content_disposition: str,
) -> StreamingResponse:
    """
    以 Content-Encoding: gzip 流式返回文件。

    Docker Desktop（Windows）端口转发 / 主机 AV 常会在识别到 ZIP/Office
    （``PK\\x03\\x04`` 等）魔数后卡住 TCP；gzip 后线上不再是原始魔数，
    浏览器与 axios(XHR) 会按 Content-Encoding 自动解压。
    不声明 Accept-Ranges（与 gzip 不兼容）。
    """
    return StreamingResponse(
        _gzip_file_iter(path),
        media_type=media_type,
        headers={
            "Content-Disposition": content_disposition,
            "Content-Encoding": "gzip",
            "Vary": "Accept-Encoding",
        },
    )


def build_document_file_response(
    storage: LocalFsStorage,
    doc: Document,
) -> Response:
    """构建原始文件下载响应。"""
    target = resolve_document_raw_file(storage, doc.knowledge_base_id, doc.id)
    download_name = (doc.filename or target.name).strip() or target.name
    return build_gzip_file_response(
        target,
        media_type=doc.mime_type or "application/octet-stream",
        content_disposition=_attachment_disposition(download_name),
    )


def build_inline_pdf_response(path: Path, filename: str) -> Response:
    """构建预览用 inline PDF 响应（同样走 gzip，避免代理卡死）。"""
    safe_name = (filename or "preview.pdf").replace('"', "")
    return build_gzip_file_response(
        path,
        media_type="application/pdf",
        content_disposition=f'inline; filename="{safe_name}"',
    )
