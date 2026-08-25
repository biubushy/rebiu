# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
"""
MCP 工具调用结构化日志（`mcp_tool_invocation` 事件）。

MCP 进程不查库解析 api_key_id；记录 key_prefix 与 trace_id，与 v1 access 日志字段对齐。
"""

from __future__ import annotations

import functools
import time
from collections.abc import Awaitable, Callable
from typing import Any, ParamSpec, TypeVar

import structlog
from fastmcp.exceptions import ToolError

from rebiu.core.security import api_key_prefix
from rebiu.mcp.bearer import optional_trace_id, require_bearer_api_key

logger = structlog.get_logger(__name__)

P = ParamSpec("P")
R = TypeVar("R")


def log_mcp_tool_invocation(
    *,
    tool_name: str,
    latency_ms: int,
    status: str,
    trace_id: str | None = None,
    key_prefix: str | None = None,
) -> None:
    """写入 `mcp_tool_invocation` 事件（JSON structlog）。"""
    payload: dict[str, object] = {
        "event": "mcp_tool_invocation",
        "tool_name": tool_name,
        "latency_ms": latency_ms,
        "status": status,
    }
    if trace_id:
        payload["trace_id"] = trace_id
    if key_prefix:
        payload["key_prefix"] = key_prefix
    logger.info(**payload)


def log_tool_invocation(tool_name: str) -> Callable[[Callable[P, Awaitable[R]]], Callable[P, Awaitable[R]]]:
    """装饰 MCP tool：记录耗时与成功/失败，不记录 Key 明文。"""

    def decorator(fn: Callable[P, Awaitable[R]]) -> Callable[P, Awaitable[R]]:
        @functools.wraps(fn)
        async def wrapper(*args: P.args, **kwargs: P.kwargs) -> R:
            started = time.perf_counter()
            status = "ok"
            trace_id = optional_trace_id()
            key_prefix: str | None = None
            try:
                try:
                    bearer = require_bearer_api_key()
                    key_prefix = api_key_prefix(bearer)
                except ToolError:
                    pass
                return await fn(*args, **kwargs)
            except ToolError:
                status = "error"
                raise
            except Exception:
                status = "error"
                raise
            finally:
                latency_ms = int((time.perf_counter() - started) * 1000)
                log_mcp_tool_invocation(
                    tool_name=tool_name,
                    latency_ms=latency_ms,
                    status=status,
                    trace_id=trace_id,
                    key_prefix=key_prefix,
                )

        return wrapper

    return decorator
