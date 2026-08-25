# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Cohere-like rerank dialect（Cohere / Jina / Together / SiliconFlow）。"""

from __future__ import annotations

from typing import Any

import httpx

from rebiu.providers.rerank._http import post_json
from rebiu.providers.rerank.dialects._results import parse_ranked_results
from rebiu.providers.rerank.registry import resolve_effective_base_url, resolve_effective_path
from rebiu.services.config_values import get_vendor_preset


class CohereLikeReranker:
    def __init__(
        self,
        *,
        config: dict[str, Any],
        http_client: httpx.AsyncClient,
    ) -> None:
        self._config = config
        self._http = http_client
        self._preset = get_vendor_preset(str(config["vendor"]))
        self._base_url = resolve_effective_base_url(config)
        self._path = resolve_effective_path(config)
        self._timeout_s = float(config.get("timeout_s") or 30)

    def _headers(self) -> dict[str, str]:
        api_key = str(self._config.get("api_key") or "")
        headers: dict[str, str] = {"Content-Type": "application/json"}
        if api_key:
            headers["Authorization"] = f"Bearer {api_key}"
        return headers

    def _body(self, query: str, docs: list[str], top_n: int) -> dict[str, Any]:
        body: dict[str, Any] = {
            "model": self._config["model"],
            "query": query,
            "documents": docs,
            self._preset.top_field: min(top_n, len(docs)),
        }
        vendor = str(self._config["vendor"])
        if vendor == "cohere" and self._config.get("max_tokens_per_doc") is not None:
            body["max_tokens_per_doc"] = int(self._config["max_tokens_per_doc"])
        if vendor == "siliconflow" and self._config.get("instruction"):
            body["instruction"] = self._config["instruction"]
        if vendor == "siliconflow":
            if self._config.get("max_chunks_per_doc") is not None:
                body["max_chunks_per_doc"] = int(self._config["max_chunks_per_doc"])
            if self._config.get("overlap_tokens") is not None:
                body["overlap_tokens"] = int(self._config["overlap_tokens"])
        if vendor == "together":
            rank_fields = self._config.get("extra", {}).get("rank_fields")
            if rank_fields is not None:
                body["rank_fields"] = rank_fields
        return body

    async def rerank(
        self, query: str, docs: list[str], top_n: int
    ) -> list[tuple[int, float]]:
        if not docs:
            return []
        payload = await post_json(
            self._http,
            f"{self._base_url}{self._path}",
            headers=self._headers(),
            body=self._body(query, docs, top_n),
            timeout_s=self._timeout_s,
        )
        list_keys = (self._preset.response_list_key, "results", "data")
        return parse_ranked_results(
            payload,
            list_keys=list_keys,
            index_field=self._preset.index_field,
            score_fields=(self._preset.score_field, "score"),
        )


def build_cohere_like(config: dict[str, Any], http_client: httpx.AsyncClient) -> CohereLikeReranker:
    return CohereLikeReranker(config=config, http_client=http_client)
