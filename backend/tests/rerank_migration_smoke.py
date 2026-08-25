"""In-container smoke: rerank config migration + validation."""

from __future__ import annotations

import json
import urllib.error
import urllib.request

BASE = "http://127.0.0.1:8080"


def _req(method: str, path: str, body: dict | None = None, token: str | None = None) -> tuple[int, dict]:
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = None if body is None else json.dumps(body).encode()
    request = urllib.request.Request(f"{BASE}{path}", data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request) as resp:
            return resp.status, json.load(resp)
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode()
        raise RuntimeError(f"HTTP {exc.code}: {detail}") from exc


def main() -> None:
    _, login = _req("POST", "/admin/auth/login", {"username": "admin", "password": "changeme"})
    token = str(login["access_token"])
    print("LOGIN_OK")

    _, cfg = _req("GET", "/admin/system/config", token=token)
    rerank = dict(cfg.get("rerank_config") or {})
    print("BEFORE", rerank.get("vendor"), rerank.get("model"))

    migrated: dict = {
        "vendor": "voyage",
        "model": "rerank-2.5-lite",
        "base_url": "https://api.voyageai.com",
        "timeout_s": 60,
        "truncation": True,
    }
    if rerank.get("api_key") and rerank["api_key"] != "***":
        migrated["api_key"] = rerank["api_key"]

    _req("PUT", "/admin/system/config", {"rerank_config": migrated}, token=token)
    print("PUT_VOYAGE_OK")

    _, cfg2 = _req("GET", "/admin/system/config", token=token)
    r2 = cfg2["rerank_config"]
    assert r2["vendor"] == "voyage"
    assert r2["model"] == "rerank-2.5-lite"
    assert r2.get("truncation") is True
    print("AFTER", r2.get("vendor"), r2.get("model"), r2.get("truncation"))

    bad_custom = {
        "vendor": "custom",
        "model": "my-rerank",
        "base_url": "https://rerank.example.com",
        "path": "/v1/rerank",
        "max_documents": 137,
        "headers_template": {"Authorization": "Bearer x"},
        "request_mapping": {"query_field": "query", "documents_field": "documents"},
        "response_mapping": {"results_path": "results"},
    }
    if rerank.get("api_key") and rerank["api_key"] != "***":
        bad_custom["api_key"] = rerank["api_key"]
    else:
        bad_custom["api_key"] = "test-key"

    try:
        _req("PUT", "/admin/system/config", {"rerank_config": bad_custom}, token=token)
        raise SystemExit("BAD_CUSTOM_SHOULD_FAIL")
    except RuntimeError as exc:
        if "HTTP 422" not in str(exc) or "max_documents 137" not in str(exc):
            raise
        print("BAD_CUSTOM_REJECTED_422")

    # restore dashscope preset used by dev UI
    restore = {
        "vendor": "dashscope",
        "model": "qwen3-rerank",
        "base_url": "https://dashscope.aliyuncs.com",
        "timeout_s": 60,
        "protocol_mode": "compatible",
        "instruct": "Given a web search query, retrieve relevant passages that answer the query.",
        "max_tokens_per_doc": 4000,
    }
    if rerank.get("api_key") and rerank["api_key"] != "***":
        restore["api_key"] = rerank["api_key"]
    _req("PUT", "/admin/system/config", {"rerank_config": restore}, token=token)
    print("RESTORE_DASHSCOPE_OK")
    print("RERANK_MIGRATION_SMOKE_OK")


if __name__ == "__main__":
    main()
