# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""解析各 vendor rerank 响应为 (index, score) 列表。"""

from __future__ import annotations

from typing import Any


def _extract_results_list(
    payload: dict[str, Any],
    *,
    list_keys: tuple[str, ...],
    nested_path: str | None = None,
) -> list[dict[str, Any]]:
    if nested_path:
        node: Any = payload
        for part in nested_path.split("."):
            if not isinstance(node, dict):
                return []
            node = node.get(part)
        if isinstance(node, list):
            return [item for item in node if isinstance(item, dict)]
        return []
    for key in list_keys:
        value = payload.get(key)
        if isinstance(value, list):
            return [item for item in value if isinstance(item, dict)]
    return []


def parse_ranked_results(
    payload: dict[str, Any],
    *,
    list_keys: tuple[str, ...] = ("results", "data"),
    nested_path: str | None = None,
    index_field: str = "index",
    score_fields: tuple[str, ...] = ("relevance_score", "score"),
) -> list[tuple[int, float]]:
    items = _extract_results_list(payload, list_keys=list_keys, nested_path=nested_path)
    ranked: list[tuple[int, float]] = []
    for item in items:
        index = int(item[index_field])
        score = 0.0
        for field in score_fields:
            if field in item:
                score = float(item[field])
                break
        ranked.append((index, score))
    return ranked
