# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""阿里云百炼 DashScope rerank（compatible / native）。"""

from __future__ import annotations

from typing import Any

import httpx

from rebiu.providers.rerank._http import post_json
from rebiu.providers.rerank.dialects._results import parse_ranked_results
from rebiu.providers.rerank.registry import resolve_effective_base_url, resolve_effective_path


class DashScopeReranker:
    def __init__(self, *, config: dict[str, Any], http_client: httpx.AsyncClient) -> None:
        self._config = config
        self._http = http_client
        self._base_url = resolve_effective_base_url(config)
        self._path = resolve_effective_path(config)
        self._timeout_s = float(config.get("timeout_s") or 30)
        self._protocol = str(config.get("protocol_mode") or "compatible")

    def _headers(self) -> dict[str, str]:
        api_key = str(self._config.get("api_key") or "")
        headers: dict[str, str] = {"Content-Type": "application/json"}
        if api_key:
            headers["Authorization"] = f"Bearer {api_key}"
        return headers

    def _compatible_body(self, query: str, docs: list[str], top_n: int) -> dict[str, Any]:
        body: dict[str, Any] = {
            "model": self._config["model"],
            "query": query,
            "documents": docs,
            "top_n": min(top_n, len(docs)),
        }
        if self._config.get("instruct"):
            body["instruct"] = self._config["instruct"]
        if self._config.get("max_tokens_per_doc") is not None:
            body["max_tokens_per_doc"] = int(self._config["max_tokens_per_doc"])
        return body

    def _native_body(self, query: str, docs: list[str], top_n: int) -> dict[str, Any]:
        parameters: dict[str, Any] = {
            "top_n": min(top_n, len(docs)),
            "return_documents": False,
        }
        if self._config.get("instruct"):
            parameters["instruct"] = self._config["instruct"]
        return {
            "model": self._config["model"],
            "input": {"query": query, "documents": docs},
            "parameters": parameters,
        }

    async def rerank(
        self, query: str, docs: list[str], top_n: int
    ) -> list[tuple[int, float]]:
        if not docs:
            return []
        if self._protocol == "native":
            body = self._native_body(query, docs, top_n)
            payload = await post_json(
                self._http,
                f"{self._base_url}{self._path}",
                headers=self._headers(),
                body=body,
                timeout_s=self._timeout_s,
            )
            return parse_ranked_results(
                payload,
                list_keys=("results",),
                nested_path="output.results",
            )
        body = self._compatible_body(query, docs, top_n)
        payload = await post_json(
            self._http,
            f"{self._base_url}{self._path}",
            headers=self._headers(),
            body=body,
            timeout_s=self._timeout_s,
        )
        return parse_ranked_results(payload, list_keys=("results", "data"))


def build_dashscope(config: dict[str, Any], http_client: httpx.AsyncClient) -> DashScopeReranker:
    return DashScopeReranker(config=config, http_client=http_client)
