"""Rerank config schema validation tests (quickstart Scenario 1 / FR-019)."""

from __future__ import annotations

import pytest

from rebiu.core.exceptions import AppError
from rebiu.schemas.rerank_config import (
    is_vl_rerank_model,
    parse_rerank_config,
    reject_rerank_config_override,
)
from rebiu.schemas.retrieval import RetrieveRequest


def test_parse_named_vendor_jina() -> None:
    cfg = parse_rerank_config(
        {
            "vendor": "jina",
            "model": "jina-reranker-v2-base-multilingual",
            "api_key": "test-key",
        }
    )
    assert cfg.vendor == "jina"


@pytest.mark.parametrize(
    "payload",
    [
        {"provider": "jina", "model": "x", "api_key": "k"},
        {"provider": "openai_compat", "model": "x", "api_key": "k"},
        {"vendor": "openai_compat", "model": "x", "api_key": "k"},
    ],
)
def test_reject_legacy_keys(payload: dict) -> None:
    with pytest.raises(AppError) as exc_info:
        parse_rerank_config(payload)
    assert exc_info.value.status_code == 422


def test_reject_vl_model_id() -> None:
    assert is_vl_rerank_model("qwen-vl-rerank")
    with pytest.raises(AppError) as exc_info:
        parse_rerank_config(
            {"vendor": "dashscope", "model": "qwen-vl-rerank", "api_key": "k"}
        )
    assert exc_info.value.status_code == 422


def test_custom_path_must_start_with_slash() -> None:
    with pytest.raises(AppError):
        parse_rerank_config(
            {
                "vendor": "custom",
                "model": "m",
                "api_key": "k",
                "base_url": "https://example.com",
                "path": "v1/rerank",
                "request_mapping": {
                    "query_field": "query",
                    "documents_field": "documents",
                },
                "response_mapping": {"results_path": "results"},
            }
        )


def test_reject_kb_rerank_config_override() -> None:
    with pytest.raises(AppError) as exc_info:
        reject_rerank_config_override(
            {"rerank_config": {"vendor": "jina"}},
            source="Knowledge base config_overrides",
        )
    assert exc_info.value.status_code == 422


def test_retrieve_request_rejects_rerank_config_body() -> None:
    with pytest.raises(Exception) as exc_info:
        RetrieveRequest.model_validate(
            {
                "query": "hello",
                "rerank_config": {"vendor": "jina", "model": "x", "api_key": "k"},
            }
        )
    assert "rerank_config" in str(exc_info.value).lower()


def test_custom_max_documents_must_be_ladder_choice() -> None:
    parse_rerank_config(
        {
            "vendor": "custom",
            "model": "m",
            "api_key": "k",
            "base_url": "https://example.com",
            "path": "/v1/rerank",
            "max_documents": 500,
            "request_mapping": {
                "query_field": "query",
                "documents_field": "documents",
            },
            "response_mapping": {"results_path": "results"},
        }
    )
    with pytest.raises(AppError):
        parse_rerank_config(
            {
                "vendor": "custom",
                "model": "m",
                "api_key": "k",
                "base_url": "https://example.com",
                "path": "/v1/rerank",
                "max_documents": 137,
                "request_mapping": {
                    "query_field": "query",
                    "documents_field": "documents",
                },
                "response_mapping": {"results_path": "results"},
            }
        )


def test_cohere_max_tokens_per_doc_preset() -> None:
    parse_rerank_config(
        {
            "vendor": "cohere",
            "model": "rerank-v4.0-fast",
            "api_key": "k",
            "max_tokens_per_doc": 4096,
        }
    )
    with pytest.raises(AppError):
        parse_rerank_config(
            {
                "vendor": "cohere",
                "model": "rerank-v4.0-fast",
                "api_key": "k",
                "max_tokens_per_doc": 3000,
            }
        )


def test_siliconflow_bge_chunk_options() -> None:
    parse_rerank_config(
        {
            "vendor": "siliconflow",
            "model": "BAAI/bge-reranker-v2-m3",
            "api_key": "k",
            "max_chunks_per_doc": 1024,
            "overlap_tokens": 32,
        }
    )
    with pytest.raises(AppError):
        parse_rerank_config(
            {
                "vendor": "siliconflow",
                "model": "Qwen/Qwen3-Reranker-8B",
                "api_key": "k",
                "max_chunks_per_doc": 1024,
            }
        )


def test_voyage_truncation_bool() -> None:
    cfg = parse_rerank_config(
        {
            "vendor": "voyage",
            "model": "rerank-2.5-lite",
            "api_key": "k",
            "truncation": False,
        }
    )
    assert cfg.truncation is False


@pytest.mark.parametrize(
    "payload",
    [
        {"vendor": "cohere", "model": "rerank-v4.0-fast"},
        {"vendor": "voyage", "model": "rerank-2.5-lite"},
        {"vendor": "jina", "model": "jina-reranker-v3"},
        {"vendor": "together", "model": "Salesforce/Llama-Rank-V1"},
        {"vendor": "dashscope", "model": "qwen3-rerank"},
        {"vendor": "siliconflow", "model": "BAAI/bge-reranker-v2-m3"},
        {"vendor": "zhipu", "model": "rerank"},
    ],
)
def test_named_rerank_vendors_allow_empty_api_key(payload: dict) -> None:
    cfg = parse_rerank_config(payload)
    assert cfg.api_key == ""
    cfg_empty = parse_rerank_config({**payload, "api_key": ""})
    assert cfg_empty.api_key == ""


def test_custom_rerank_allows_empty_api_key() -> None:
    cfg = parse_rerank_config(
        {
            "vendor": "custom",
            "model": "m",
            "base_url": "https://example.com",
            "path": "/v1/rerank",
            "request_mapping": {
                "query_field": "query",
                "documents_field": "documents",
            },
            "response_mapping": {"results_path": "results"},
        }
    )
    assert cfg.api_key == ""
