"""Phase 4 smoke: legacy embedding rejection + no env fallback."""

from __future__ import annotations

import os

from rebiu.core.exceptions import AppError
from rebiu.schemas.embedding_config import parse_embedding_config, reject_legacy_embedding_keys
from rebiu.services.env_fallback import bootstrap_system_config_dict, resolve_embedding_config
from rebiu.config import Settings


def _assert_legacy_rejected() -> None:
    for payload in (
        {"model": "text-embedding-v4", "api_key": "k", "dimension": 1024, "batch_size": 10},
        {"provider": "openai", "model": "x", "api_key": "k", "dimension": 1024, "batch_size": 10},
        {"provider": "openai_compat", "model": "x", "api_key": "k", "dimension": 1024, "batch_size": 10},
        {"vendor": "openai_compat", "model": "x", "api_key": "k", "dimension": 1024, "batch_size": 10},
    ):
        try:
            parse_embedding_config(payload)
        except AppError as exc:
            assert exc.status_code == 422, payload
        else:
            raise AssertionError(f"expected 422 for {payload}")


def _assert_env_fallback_inactive() -> None:
    os.environ["EMBEDDING_MODEL"] = "legacy-model"
    os.environ["EMBEDDING_API_KEY"] = "legacy-key"
    os.environ["EMBEDDING_DIMENSION"] = "768"
    resolved = resolve_embedding_config({})
    assert resolved == {}, resolved
    bootstrap = bootstrap_system_config_dict(Settings())
    assert bootstrap["embedding_config"] == {}, bootstrap["embedding_config"]


def _assert_stored_passthrough() -> None:
    stored = {
        "vendor": "openai",
        "model": "text-embedding-3-small",
        "api_key": "k",
        "dimension": 1536,
        "batch_size": 64,
    }
    assert resolve_embedding_config(stored) == stored


def main() -> None:
    _assert_legacy_rejected()
    _assert_env_fallback_inactive()
    _assert_stored_passthrough()
    reject_legacy_embedding_keys(
        {
            "vendor": "openai",
            "model": "text-embedding-3-small",
            "api_key": "k",
            "dimension": 1536,
            "batch_size": 64,
        }
    )
    print("PHASE4_OK")


if __name__ == "__main__":
    main()
