"""Phase 4 smoke: legacy rejection + no env rerank fallback."""

from __future__ import annotations

import os

from rebiu.core.exceptions import AppError
from rebiu.schemas.rerank_config import parse_rerank_config, reject_legacy_rerank_keys
from rebiu.services.env_fallback import bootstrap_system_config_dict, resolve_rerank_config
from rebiu.config import Settings


def _assert_legacy_rejected() -> None:
    for payload in (
        {"provider": "jina", "model": "x", "api_key": "k"},
        {"provider": "openai_compat", "model": "x", "api_key": "k"},
        {"vendor": "openai_compat", "model": "x", "api_key": "k"},
    ):
        try:
            parse_rerank_config(payload)
        except AppError as exc:
            assert exc.status_code == 422, payload
        else:
            raise AssertionError(f"expected 422 for {payload}")


def _assert_env_fallback_inactive() -> None:
    os.environ["RERANK_PROVIDER"] = "jina"
    os.environ["RERANK_MODEL"] = "legacy-model"
    os.environ["RERANK_API_KEY"] = "legacy-key"
    resolved = resolve_rerank_config({})
    assert resolved == {}, resolved
    bootstrap = bootstrap_system_config_dict(Settings())
    assert bootstrap["rerank_config"] == {}, bootstrap["rerank_config"]


def _assert_stored_passthrough() -> None:
    stored = {
        "vendor": "jina",
        "model": "jina-reranker-v2-base-multilingual",
        "api_key": "k",
    }
    assert resolve_rerank_config(stored) == stored


def main() -> None:
    _assert_legacy_rejected()
    _assert_env_fallback_inactive()
    _assert_stored_passthrough()
    reject_legacy_rerank_keys({"vendor": "jina", "model": "m", "api_key": "k"})
    print("PHASE4_OK")


if __name__ == "__main__":
    main()
