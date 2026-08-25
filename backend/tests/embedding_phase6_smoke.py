"""Phase 6 smoke: reject KB/request embedding_config overrides."""

from __future__ import annotations

import pydantic

from rebiu.core.exceptions import AppError
from rebiu.db.models import SystemConfig
from rebiu.schemas.embedding_config import reject_embedding_config_override
from rebiu.schemas.retrieval import RetrieveRequest
from rebiu.services.config_resolver import resolve_effective_config
from rebiu.services.kb_config_overrides import normalize_kb_config_overrides


def _system_config(embedding_config: dict | None = None) -> SystemConfig:
    return SystemConfig(
        embedding_config=embedding_config or {},
        rerank_config={},
        default_chunk_size=512,
        default_chunk_overlap=64,
        default_chunk_top_n=50,
        default_rerank_top_n=10,
        default_doc_top_k=3,
        default_max_return_bytes=524288,
    )


def _assert_kb_override_rejected() -> None:
    system = _system_config(
        {
            "vendor": "openai",
            "model": "text-embedding-3-small",
            "api_key": "k",
            "dimension": 1536,
            "batch_size": 64,
        }
    )
    try:
        resolve_effective_config(
            system,
            kb_overrides={
                "embedding_config": {
                    "vendor": "cohere",
                    "model": "x",
                    "api_key": "k",
                    "dimension": 1024,
                    "batch_size": 96,
                }
            },
        )
    except AppError as exc:
        assert exc.status_code == 422
        assert "embedding_config" in str(exc.message).lower()
    else:
        raise AssertionError("expected 422 for KB embedding_config override")


def _assert_request_override_rejected() -> None:
    system = _system_config()
    try:
        resolve_effective_config(
            system,
            request_overrides={
                "embedding_config": {
                    "vendor": "openai",
                    "model": "x",
                    "api_key": "k",
                    "dimension": 1536,
                    "batch_size": 64,
                }
            },
        )
    except AppError as exc:
        assert exc.status_code == 422
    else:
        raise AssertionError("expected 422 for request embedding_config override")


def _assert_system_only_passthrough() -> None:
    stored = {
        "vendor": "openai",
        "model": "text-embedding-3-small",
        "api_key": "k",
        "dimension": 1536,
        "batch_size": 64,
    }
    system = _system_config(stored)
    effective = resolve_effective_config(system, kb_overrides={"chunk_top_n": 5})
    assert effective.embedding_config == stored
    assert effective.chunk_top_n == 5


def _assert_retrieve_body_rejected() -> None:
    try:
        RetrieveRequest.model_validate(
            {
                "query": "hello",
                "embedding_config": {
                    "vendor": "openai",
                    "model": "x",
                    "api_key": "k",
                    "dimension": 1536,
                    "batch_size": 64,
                },
            }
        )
    except pydantic.ValidationError as exc:
        assert "embedding_config" in str(exc).lower()
    else:
        raise AssertionError("expected ValidationError for retrieve body embedding_config")


def _assert_kb_save_rejected() -> None:
    try:
        normalize_kb_config_overrides(
            {
                "embedding_config": {
                    "vendor": "openai",
                    "model": "x",
                    "api_key": "k",
                    "dimension": 1536,
                    "batch_size": 64,
                }
            }
        )
    except AppError as exc:
        assert exc.status_code == 422
    else:
        raise AssertionError("expected 422 for KB save embedding_config override")


def main() -> None:
    _assert_kb_override_rejected()
    _assert_request_override_rejected()
    _assert_system_only_passthrough()
    _assert_retrieve_body_rejected()
    _assert_kb_save_rejected()
    print("PHASE6_OK")


if __name__ == "__main__":
    main()
