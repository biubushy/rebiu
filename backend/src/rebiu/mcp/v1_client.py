# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
"""内网 v1 API httpx 转发（Bearer + trace 头）。"""

from __future__ import annotations

import json
import uuid
from typing import Any

import httpx

from rebiu.schemas.retrieval import RetrieveRequest, RetrieveResponse
from rebiu.schemas.v1_document import V1DocumentContentOut, V1DocumentListItem, V1DocumentListOut

_AUTH_HINT = "Use the same Bearer API Key on GET download_url"


class V1ForwardError(Exception):
    """v1 非 2xx 响应，供 MCP tool 转为 ToolError。"""

    def __init__(self, status_code: int, message: str) -> None:
        self.status_code = status_code
        self.message = message
        super().__init__(message)


class V1Client:
    """MCP tools 共用的 v1 转发客户端。"""

    def __init__(self, base_url: str, http: httpx.AsyncClient) -> None:
        self._base = base_url.rstrip("/")
        self._http = http

    @staticmethod
    def build_headers(
        bearer_token: str,
        trace_id: str | None = None,
        *,
        json_body: bool = False,
    ) -> dict[str, str]:
        headers = {"Authorization": f"Bearer {bearer_token}"}
        if json_body:
            headers["Content-Type"] = "application/json"
        if trace_id:
            headers["X-Trace-Id"] = trace_id
        return headers

    @staticmethod
    def _error_message(response: httpx.Response) -> str:
        try:
            payload = response.json()
        except json.JSONDecodeError:
            return response.text or f"HTTP {response.status_code}"
        if isinstance(payload, dict):
            err = payload.get("error")
            if isinstance(err, dict) and err.get("message"):
                return str(err["message"])
            detail = payload.get("detail")
            if detail is not None:
                return str(detail)
        return response.text or f"HTTP {response.status_code}"

    async def _get_json(
        self,
        bearer_token: str,
        path: str,
        *,
        trace_id: str | None = None,
        params: dict[str, Any] | None = None,
    ) -> httpx.Response:
        url = f"{self._base}{path}"
        return await self._http.get(
            url,
            params=params,
            headers=self.build_headers(bearer_token, trace_id),
        )

    async def post_retrieve(
        self,
        bearer_token: str,
        body: RetrieveRequest | dict[str, Any],
        *,
        trace_id: str | None = None,
    ) -> RetrieveResponse:
        """等价 POST /v1/retrieve。"""
        req = body if isinstance(body, RetrieveRequest) else RetrieveRequest.model_validate(body)
        url = f"{self._base}/v1/retrieve"
        response = await self._http.post(
            url,
            json=req.model_dump(mode="json", exclude_none=True),
            headers=self.build_headers(bearer_token, trace_id, json_body=True),
        )
        if response.status_code >= 400:
            raise V1ForwardError(response.status_code, self._error_message(response))
        return RetrieveResponse.model_validate(response.json())

    async def get_documents_list(
        self,
        bearer_token: str,
        *,
        path_prefix: str | None = None,
        status: str | None = None,
        page: int = 1,
        page_size: int = 20,
        trace_id: str | None = None,
    ) -> V1DocumentListOut:
        """等价 GET /v1/documents。"""
        params: dict[str, Any] = {"page": page, "page_size": page_size}
        if path_prefix is not None and path_prefix.strip():
            params["path_prefix"] = path_prefix
        if status is not None and status.strip():
            params["status"] = status
        response = await self._get_json(
            bearer_token,
            "/v1/documents",
            trace_id=trace_id,
            params=params,
        )
        if response.status_code >= 400:
            raise V1ForwardError(response.status_code, self._error_message(response))
        return V1DocumentListOut.model_validate(response.json())

    async def get_document_content(
        self,
        bearer_token: str,
        document_id: uuid.UUID,
        *,
        trace_id: str | None = None,
    ) -> V1DocumentContentOut:
        """等价 GET /v1/documents/{id}/content。"""
        response = await self._get_json(
            bearer_token,
            f"/v1/documents/{document_id}/content",
            trace_id=trace_id,
        )
        if response.status_code >= 400:
            raise V1ForwardError(response.status_code, self._error_message(response))
        return V1DocumentContentOut.model_validate(response.json())

    @staticmethod
    def format_download_url(public_api_base: str | None, document_id: uuid.UUID) -> str:
        path = f"/v1/documents/{document_id}/download"
        if public_api_base and public_api_base.strip():
            return f"{public_api_base.rstrip('/')}{path}"
        return path

    async def find_document_item(
        self,
        bearer_token: str,
        document_id: uuid.UUID,
        *,
        trace_id: str | None = None,
    ) -> V1DocumentListItem:
        """在 Key 绑定 KB 内分页查找文档 metadata（用于 download 指引）。"""
        page = 1
        page_size = 100
        while True:
            listing = await self.get_documents_list(
                bearer_token,
                page=page,
                page_size=page_size,
                trace_id=trace_id,
            )
            for item in listing.items:
                if item.document_id == document_id:
                    return item
            if page * listing.page_size >= listing.total:
                break
            page += 1
        raise V1ForwardError(404, "Document not found")

    async def build_download_guidance(
        self,
        bearer_token: str,
        document_id: uuid.UUID,
        *,
        trace_id: str | None = None,
        public_api_base: str | None = None,
    ) -> dict[str, Any]:
        """download tool 输出：元数据 + URL，不拉取二进制。"""
        item = await self.find_document_item(bearer_token, document_id, trace_id=trace_id)
        download_url = self.format_download_url(public_api_base, document_id)
        auth_hint = _AUTH_HINT
        if not public_api_base:
            auth_hint = f"{_AUTH_HINT}; prepend your public API base URL to the relative download_url"
        return {
            "document_id": str(item.document_id),
            "filename": item.filename,
            "relative_path": item.relative_path,
            "mime_type": item.mime_type,
            "download_url": download_url,
            "auth_hint": auth_hint,
        }

    @property
    def http(self) -> httpx.AsyncClient:
        return self._http

    @property
    def base_url(self) -> str:
        return self._base
