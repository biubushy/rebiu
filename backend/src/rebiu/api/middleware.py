# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""请求中间件：trace_id 注入与结构化 access log。"""

import time
import uuid

from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response

from rebiu.core.logging import bind_trace_id, clear_context, get_logger

_access_logger = get_logger("access")


class TraceIdMiddleware(BaseHTTPMiddleware):
    HEADER = "X-Trace-Id"

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        trace_id = request.headers.get(self.HEADER) or str(uuid.uuid4())
        bind_trace_id(trace_id)
        request.state.trace_id = trace_id
        start = time.perf_counter()
        status_code = 500
        try:
            response = await call_next(request)
            status_code = response.status_code
            response.headers[self.HEADER] = trace_id
            return response
        finally:
            duration_ms = round((time.perf_counter() - start) * 1000, 2)
            _access_logger.info(
                "http_request",
                method=request.method,
                path=request.url.path,
                status_code=status_code,
                duration_ms=duration_ms,
            )
            clear_context()
