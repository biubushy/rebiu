"""Phase 6 smoke: reject KB/request rerank_config overrides."""

from __future__ import annotations

import pydantic

from rebiu.core.exceptions import AppError
from rebiu.db.models import SystemConfig
from rebiu.schemas.retrieval import RetrieveRequest
from rebiu.services.config_resolver import resolve_effective_config


def _system_config(rerank_config: dict | None = None) -> SystemConfig:
    return SystemConfig(
        rerank_config=rerank_config or {},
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
            "vendor": "jina",
            "model": "jina-reranker-v2-base-multilingual",
            "api_key": "k",
        }
    )
    try:
        resolve_effective_config(
            system,
            kb_overrides={"rerank_config": {"vendor": "cohere", "model": "x", "api_key": "k"}},
        )
    except AppError as exc:
        assert exc.status_code == 422
        assert "rerank_config" in str(exc.message).lower()
    else:
        raise AssertionError("expected 422 for KB rerank_config override")


def _assert_request_override_rejected() -> None:
    system = _system_config()
    try:
        resolve_effective_config(
            system,
            request_overrides={"rerank_config": {"vendor": "jina", "model": "x", "api_key": "k"}},
        )
    except AppError as exc:
        assert exc.status_code == 422
    else:
        raise AssertionError("expected 422 for request rerank_config override")


def _assert_system_only_passthrough() -> None:
    stored = {
        "vendor": "jina",
        "model": "jina-reranker-v2-base-multilingual",
        "api_key": "k",
    }
    system = _system_config(stored)
    effective = resolve_effective_config(system, kb_overrides={"rerank_top_n": 5})
    assert effective.rerank_config == stored
    assert effective.rerank_top_n == 5


def _assert_retrieve_body_rejected() -> None:
    try:
        RetrieveRequest.model_validate(
            {
                "query": "hello",
                "rerank_config": {"vendor": "jina", "model": "x", "api_key": "k"},
            }
        )
    except pydantic.ValidationError as exc:
        assert "rerank_config" in str(exc).lower()
    else:
        raise AssertionError("expected ValidationError for retrieve body rerank_config")


def main() -> None:
    _assert_kb_override_rejected()
    _assert_request_override_rejected()
    _assert_system_only_passthrough()
    _assert_retrieve_body_rejected()
    print("PHASE6_OK")


if __name__ == "__main__":
    main()
