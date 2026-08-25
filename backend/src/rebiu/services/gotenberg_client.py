# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
Gotenberg 8 LibreOffice 转换客户端（httpx）。
"""

from __future__ import annotations

import httpx

from rebiu.core.exceptions import AppError, ErrorCode

GOTENBERG_CONVERT_PATH = "/forms/libreoffice/convert"
DEFAULT_TIMEOUT_S = 120.0
HEALTH_TIMEOUT_S = 3.0


def _normalize_base(gotenberg_url: str | None) -> str | None:
    url = (gotenberg_url or "").strip()
    return url.rstrip("/") if url else None


async def is_converter_available(gotenberg_url: str | None) -> bool:
    """Gotenberg 已配置且 /health 可达。"""
    base = _normalize_base(gotenberg_url)
    if not base:
        return False
    try:
        async with httpx.AsyncClient(timeout=HEALTH_TIMEOUT_S) as client:
            resp = await client.get(f"{base}/health")
            return resp.status_code == 200
    except httpx.HTTPError:
        return False


async def convert_to_pdf(
    gotenberg_url: str | None,
    data: bytes,
    filename: str,
    *,
    timeout_s: float = DEFAULT_TIMEOUT_S,
) -> bytes:
    """
    调用 Gotenberg LibreOffice 模块将 Office 文档转为 PDF。

    Raises:
        AppError: SERVICE_UNAVAILABLE（未配置、网络错误、503 超时）
    """
    base = _normalize_base(gotenberg_url)
    if not base:
        raise AppError(
            ErrorCode.SERVICE_UNAVAILABLE,
            "Document converter is not configured",
            status_code=503,
        )

    url = f"{base}{GOTENBERG_CONVERT_PATH}"
    try:
        async with httpx.AsyncClient(timeout=timeout_s) as client:
            resp = await client.post(
                url,
                files={"files": (filename, data, "application/octet-stream")},
            )
    except httpx.TimeoutException as exc:
        raise AppError(
            ErrorCode.SERVICE_UNAVAILABLE,
            "Document conversion timed out",
            status_code=503,
        ) from exc
    except httpx.HTTPError as exc:
        raise AppError(
            ErrorCode.SERVICE_UNAVAILABLE,
            "Document converter is unreachable",
            status_code=503,
        ) from exc

    if resp.status_code == 503:
        raise AppError(
            ErrorCode.SERVICE_UNAVAILABLE,
            "Document conversion timed out on converter",
            status_code=503,
        )
    if resp.status_code >= 400:
        raise AppError(
            ErrorCode.SERVICE_UNAVAILABLE,
            f"Document conversion failed: HTTP {resp.status_code}",
            status_code=503,
        )

    content_type = resp.headers.get("content-type", "")
    if "pdf" not in content_type.lower() and not resp.content.startswith(b"%PDF"):
        raise AppError(
            ErrorCode.SERVICE_UNAVAILABLE,
            "Document conversion did not return PDF",
            status_code=503,
        )
    return resp.content
