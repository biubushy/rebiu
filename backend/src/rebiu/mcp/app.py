# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
"""
MCP 网关 FastMCP 进程入口。

独立容器 CMD：`python -m rebiu.mcp.app`；HTTP transport 默认 `/mcp`。
"""

from __future__ import annotations

import uuid
from typing import Any

import httpx
from fastmcp import FastMCP
from fastmcp.exceptions import ToolError
from starlette.middleware import Middleware
from starlette.requests import Request
from starlette.responses import JSONResponse

from rebiu.config import get_settings
from rebiu.core.logging import setup_logging
from rebiu.mcp.bearer import optional_trace_id, require_bearer_api_key
from rebiu.mcp.gateway import McpGatewayDisabledMiddleware
from rebiu.mcp.tool_invocation import log_tool_invocation
from rebiu.mcp.v1_client import V1Client, V1ForwardError
from rebiu.schemas.retrieval import RetrieveRequest
from rebiu.services.public_url import fetch_resolved_api_public_base_url

mcp = FastMCP("rebiu")

_settings = get_settings()
_v1_http = httpx.AsyncClient(timeout=60.0)
_v1_client = V1Client(_settings.rebiu_api_internal_url, _v1_http)


@mcp.custom_route("/health", methods=["GET"])
async def health(_request: Request) -> JSONResponse:
    return JSONResponse({"status": "ok"})


@mcp.tool(name="retrieve_chunks")
@log_tool_invocation("retrieve_chunks")
async def retrieve_chunks(
    query: str,
    top_k: int | None = None,
    rerank_top_n: int | None = None,
) -> dict[str, Any]:
    """语义 chunk 召回，等价 POST /v1/retrieve。"""
    bearer = require_bearer_api_key()
    trace_id = optional_trace_id()
    body = RetrieveRequest(
        query=query,
        top_k=top_k,
        rerank_top_n=rerank_top_n,
    )
    try:
        result = await _v1_client.post_retrieve(bearer, body, trace_id=trace_id)
    except V1ForwardError as exc:
        raise ToolError(f"v1 retrieve failed ({exc.status_code}): {exc.message}") from exc
    return result.model_dump(mode="json")


@mcp.tool(name="get_document_content")
@log_tool_invocation("get_document_content")
async def get_document_content(document_id: str) -> dict[str, Any]:
    """取回文档 parsed fulltext，等价 GET /v1/documents/{id}/content。"""
    bearer = require_bearer_api_key()
    trace_id = optional_trace_id()
    try:
        doc_uuid = uuid.UUID(document_id)
    except ValueError as exc:
        raise ToolError("Invalid document_id") from exc
    try:
        result = await _v1_client.get_document_content(bearer, doc_uuid, trace_id=trace_id)
    except V1ForwardError as exc:
        raise ToolError(
            f"v1 document content failed ({exc.status_code}): {exc.message}"
        ) from exc
    return result.model_dump(mode="json")


@mcp.tool(name="list_documents")
@log_tool_invocation("list_documents")
async def list_documents(
    path_prefix: str | None = None,
    status: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> dict[str, Any]:
    """列举 API Key 绑定知识库内的文档，等价 GET /v1/documents。"""
    bearer = require_bearer_api_key()
    trace_id = optional_trace_id()
    try:
        result = await _v1_client.get_documents_list(
            bearer,
            path_prefix=path_prefix,
            status=status,
            page=page,
            page_size=page_size,
            trace_id=trace_id,
        )
    except V1ForwardError as exc:
        raise ToolError(f"v1 list documents failed ({exc.status_code}): {exc.message}") from exc
    return result.model_dump(mode="json")


@mcp.tool(name="download_document")
@log_tool_invocation("download_document")
async def download_document(document_id: str) -> dict[str, Any]:
    """返回文档下载指引（JSON + download_url），不传输文件二进制。"""
    bearer = require_bearer_api_key()
    trace_id = optional_trace_id()
    try:
        doc_uuid = uuid.UUID(document_id)
    except ValueError as exc:
        raise ToolError("Invalid document_id") from exc
    public_api_base = await fetch_resolved_api_public_base_url(_settings)
    try:
        return await _v1_client.build_download_guidance(
            bearer,
            doc_uuid,
            trace_id=trace_id,
            public_api_base=public_api_base,
        )
    except V1ForwardError as exc:
        raise ToolError(
            f"v1 download guidance failed ({exc.status_code}): {exc.message}"
        ) from exc


def main() -> None:
    settings = get_settings()
    setup_logging(settings.log_level)
    mcp.run(
        transport="http",
        host=settings.mcp_host,
        port=settings.mcp_port,
        middleware=[Middleware(McpGatewayDisabledMiddleware, redis_url=settings.redis_url)],
        show_banner=True,
    )


if __name__ == "__main__":
    main()
