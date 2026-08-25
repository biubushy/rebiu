# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
"""
MCP HTTP 门禁：disabled 时返回 503 + MCP_GATEWAY_DISABLED。

在 Streamable HTTP 入口以 ASGI 中间件执行，避免进入 MCP 协议处理。
"""

from __future__ import annotations

import json
from typing import Any

from rebiu.core.exceptions import ErrorCode
from rebiu.services.mcp_gateway import is_mcp_enabled_redis_url

_DISABLED_BODY = {
    "error": {
        "code": ErrorCode.MCP_GATEWAY_DISABLED.value,
        "message": "MCP gateway is disabled",
        "details": {},
    }
}


class McpGatewayDisabledMiddleware:
    """Starlette/FastMCP ASGI 中间件：/mcp 路径启停检查。"""

    def __init__(self, app: Any, *, redis_url: str, gated_path_prefix: str = "/mcp") -> None:
        self.app = app
        self.redis_url = redis_url
        self.gated_path_prefix = gated_path_prefix

    async def __call__(self, scope: dict[str, Any], receive: Any, send: Any) -> None:
        if scope.get("type") != "http":
            await self.app(scope, receive, send)
            return

        path = scope.get("path") or ""
        if not path.startswith(self.gated_path_prefix):
            await self.app(scope, receive, send)
            return

        if await is_mcp_enabled_redis_url(self.redis_url):
            await self.app(scope, receive, send)
            return

        body = json.dumps(_DISABLED_BODY).encode("utf-8")
        await send(
            {
                "type": "http.response.start",
                "status": 503,
                "headers": [
                    (b"content-type", b"application/json; charset=utf-8"),
                    (b"content-length", str(len(body)).encode()),
                ],
            }
        )
        await send({"type": "http.response.body", "body": body})
