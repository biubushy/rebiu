# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""声明式 custom rerank adapter（vendor: custom）。"""

from __future__ import annotations

from typing import Any

import httpx

from rebiu.providers.rerank._http import post_json
from rebiu.providers.rerank.dialects._results import parse_ranked_results
from rebiu.providers.rerank.registry import resolve_effective_base_url, resolve_effective_path

_API_KEY_PLACEHOLDER = "{{api_key}}"


def _render_headers(template: dict[str, str], api_key: str) -> dict[str, str]:
    headers: dict[str, str] = {}
    for key, value in template.items():
        if _API_KEY_PLACEHOLDER in value and not api_key:
            continue
        headers[key] = value.replace(_API_KEY_PLACEHOLDER, api_key)
    headers.setdefault("Content-Type", "application/json")
    return headers


class CustomReranker:
    def __init__(
        self,
        *,
        config: dict[str, Any],
        http_client: httpx.AsyncClient,
    ) -> None:
        self._config = config
        self._http = http_client
        self._base_url = resolve_effective_base_url(config)
        self._path = resolve_effective_path(config)
        self._timeout_s = float(config.get("timeout_s") or 30)
        self._req = dict(config["request_mapping"])
        self._resp = dict(config["response_mapping"])

    def _body(self, query: str, docs: list[str], top_n: int) -> dict[str, Any]:
        mapping = self._req
        body: dict[str, Any] = dict(mapping.get("fixed_body") or {})
        body[str(mapping["query_field"])] = query
        body[str(mapping["documents_field"])] = docs
        model_field = str(mapping.get("model_field") or "model")
        body[model_field] = self._config["model"]
        top_field = mapping.get("top_n_field")
        if top_field:
            body[str(top_field)] = min(top_n, len(docs))
        ret_field = mapping.get("return_documents_field")
        if ret_field:
            body[str(ret_field)] = False
        return body

    async def rerank(
        self, query: str, docs: list[str], top_n: int
    ) -> list[tuple[int, float]]:
        if not docs:
            return []
        headers_tpl = dict(self._config.get("headers_template") or {})
        headers = _render_headers(headers_tpl, str(self._config.get("api_key") or ""))
        payload = await post_json(
            self._http,
            f"{self._base_url}{self._path}",
            headers=headers,
            body=self._body(query, docs, top_n),
            timeout_s=self._timeout_s,
        )
        resp = self._resp
        score_field = str(resp.get("score_field") or "relevance_score")
        return parse_ranked_results(
            payload,
            list_keys=(),
            nested_path=str(resp["results_path"]),
            index_field=str(resp.get("index_field") or "index"),
            score_fields=(score_field, "score", "relevance_score"),
        )


def build_custom(config: dict[str, Any], http_client: httpx.AsyncClient) -> CustomReranker:
    return CustomReranker(config=config, http_client=http_client)
