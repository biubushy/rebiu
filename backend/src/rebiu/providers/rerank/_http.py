# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Rerank 上游 HTTP 共用 transport。"""

from __future__ import annotations

from typing import Any

import httpx


async def post_json(
    client: httpx.AsyncClient,
    url: str,
    *,
    headers: dict[str, str],
    body: dict[str, Any],
    timeout_s: float,
) -> dict[str, Any]:
    response = await client.post(
        url,
        headers=headers,
        json=body,
        timeout=timeout_s,
    )
    response.raise_for_status()
    payload = response.json()
    if not isinstance(payload, dict):
        raise ValueError("rerank upstream response must be a JSON object")
    return payload
