# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Cloudflare Workers AI 原生 ai/run rerank dialect。"""

from __future__ import annotations

from typing import Any

import httpx

from rebiu.providers.cloudflare._url import resolve_cloudflare_run_path
from rebiu.providers.rerank._http import post_json
from rebiu.providers.rerank.dialects._results import parse_ranked_results
from rebiu.providers.rerank.registry import resolve_effective_base_url


class CloudflareReranker:
    def __init__(
        self,
        *,
        config: dict[str, Any],
        http_client: httpx.AsyncClient,
    ) -> None:
        self._config = config
        self._http = http_client
        self._base_url = resolve_effective_base_url(config)
        self._timeout_s = float(config.get("timeout_s") or 30)

    def _headers(self) -> dict[str, str]:
        api_key = str(self._config.get("api_key") or "")
        headers: dict[str, str] = {"Content-Type": "application/json"}
        if api_key:
            headers["Authorization"] = f"Bearer {api_key}"
        return headers

    def _body(self, query: str, docs: list[str], top_n: int) -> dict[str, Any]:
        return {
            "query": query,
            "contexts": [{"text": doc} for doc in docs],
            "top_k": min(top_n, len(docs)),
        }

    async def rerank(
        self, query: str, docs: list[str], top_n: int
    ) -> list[tuple[int, float]]:
        if not docs:
            return []
        path = resolve_cloudflare_run_path(self._config)
        payload = await post_json(
            self._http,
            f"{self._base_url}{path}",
            headers=self._headers(),
            body=self._body(query, docs, top_n),
            timeout_s=self._timeout_s,
        )
        result = payload.get("result")
        nested = result if isinstance(result, dict) else payload
        return parse_ranked_results(
            nested,
            list_keys=("response",),
            index_field="id",
            score_fields=("score",),
        )


def build_cloudflare(config: dict[str, Any], http_client: httpx.AsyncClient) -> CloudflareReranker:
    return CloudflareReranker(config=config, http_client=http_client)
