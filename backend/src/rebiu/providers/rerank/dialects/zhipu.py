# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""智谱 rerank dialect。"""

from __future__ import annotations

from typing import Any

import httpx

from rebiu.providers.rerank._http import post_json
from rebiu.providers.rerank.dialects._results import parse_ranked_results
from rebiu.providers.rerank.registry import resolve_effective_base_url, resolve_effective_path


class ZhipuReranker:
    def __init__(self, *, config: dict[str, Any], http_client: httpx.AsyncClient) -> None:
        self._config = config
        self._http = http_client
        self._base_url = resolve_effective_base_url(config)
        self._path = resolve_effective_path(config)
        self._timeout_s = float(config.get("timeout_s") or 30)

    def _headers(self) -> dict[str, str]:
        api_key = str(self._config.get("api_key") or "")
        headers: dict[str, str] = {"Content-Type": "application/json"}
        if api_key:
            headers["Authorization"] = f"Bearer {api_key}"
        return headers

    async def rerank(
        self, query: str, docs: list[str], top_n: int
    ) -> list[tuple[int, float]]:
        if not docs:
            return []
        body = {
            "model": self._config["model"],
            "query": query,
            "documents": docs,
            "top_n": min(top_n, len(docs)),
        }
        payload = await post_json(
            self._http,
            f"{self._base_url}{self._path}",
            headers=self._headers(),
            body=body,
            timeout_s=self._timeout_s,
        )
        return parse_ranked_results(payload, list_keys=("results", "data"))


def build_zhipu(config: dict[str, Any], http_client: httpx.AsyncClient) -> ZhipuReranker:
    return ZhipuReranker(config=config, http_client=http_client)
