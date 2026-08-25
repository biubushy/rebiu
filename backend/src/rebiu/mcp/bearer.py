# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
"""从 MCP HTTP 请求头解析 Bearer API Key。"""

from __future__ import annotations

from fastmcp.exceptions import ToolError
from fastmcp.server.dependencies import get_http_headers


def require_bearer_api_key() -> str:
    """读取当前请求的 Authorization Bearer，供 v1 转发。"""
    # FastMCP 默认从 get_http_headers() 剔除 authorization，须显式 include。
    headers = get_http_headers(include={"authorization"})
    auth = headers.get("authorization") or headers.get("Authorization") or ""
    if not auth.lower().startswith("bearer "):
        raise ToolError("Missing Authorization: Bearer API Key")
    token = auth[7:].strip()
    if not token:
        raise ToolError("Missing Authorization: Bearer API Key")
    return token


def optional_trace_id() -> str | None:
    headers = get_http_headers()
    return headers.get("x-trace-id") or headers.get("X-Trace-Id")
