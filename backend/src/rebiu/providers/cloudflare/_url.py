# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Cloudflare Workers AI 原生 ai/run URL 拼装。"""

from __future__ import annotations

from typing import Any
from urllib.parse import quote


def resolve_cloudflare_run_path(config: dict[str, Any]) -> str:
    account_id = str(config.get("account_id") or "").strip()
    if not account_id:
        raise ValueError("cloudflare vendor requires account_id")
    model = str(config.get("model") or "").strip()
    if not model:
        raise ValueError("cloudflare vendor requires model")
    encoded_model = quote(model, safe="")
    return f"/accounts/{account_id}/ai/run/{encoded_model}"
