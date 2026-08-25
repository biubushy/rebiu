"""Embedding config schema validation tests (quickstart Scenarios 1 / 8)."""

from __future__ import annotations

import pytest

from rebiu.core.exceptions import AppError
from rebiu.schemas.embedding_config import (
    is_vl_embedding_model,
    parse_embedding_config,
    reject_embedding_config_override,
    reject_legacy_embedding_keys,
)
from rebiu.schemas.retrieval import RetrieveRequest


def test_parse_named_vendor_dashscope() -> None:
    cfg = parse_embedding_config(
        {
            "vendor": "dashscope",
            "model": "text-embedding-v4",
            "api_key": "test-key",
            "dimension": 1024,
            "batch_size": 10,
            "protocol_mode": "compatible",
        }
    )
    assert cfg.vendor == "dashscope"
    assert cfg.dimension == 1024


@pytest.mark.parametrize(
    "payload",
    [
        {"provider": "openai", "model": "x", "api_key": "k", "dimension": 1536, "batch_size": 64},
        {"provider": "openai_compat", "model": "x", "api_key": "k", "dimension": 1536, "batch_size": 64},
        {"vendor": "openai_compat", "model": "x", "api_key": "k", "dimension": 1536, "batch_size": 64},
        {"model": "text-embedding-v4", "api_key": "k", "dimension": 1024, "batch_size": 10},
    ],
)
def test_reject_legacy_or_flat_keys(payload: dict) -> None:
    with pytest.raises(AppError) as exc_info:
        parse_embedding_config(payload)
    assert exc_info.value.status_code == 422


def test_reject_vl_model_id() -> None:
    assert is_vl_embedding_model("jina-embeddings-v5-omni-small")
    with pytest.raises(AppError) as exc_info:
        parse_embedding_config(
            {
                "vendor": "jina",
                "model": "jina-embeddings-v5-omni-small",
                "api_key": "k",
                "dimension": 1024,
                "batch_size": 32,
            }
        )
    assert exc_info.value.status_code == 422


def test_zhipu_batch_size_over_vendor_max() -> None:
    with pytest.raises(AppError) as exc_info:
        parse_embedding_config(
            {
                "vendor": "zhipu",
                "model": "embedding-3",
                "api_key": "k",
                "dimension": 1024,
                "batch_size": 128,
            }
        )
    assert exc_info.value.status_code == 422


def test_zhipu_dimension_not_in_allowed_set() -> None:
    with pytest.raises(AppError) as exc_info:
        parse_embedding_config(
            {
                "vendor": "zhipu",
                "model": "embedding-3",
                "api_key": "k",
                "dimension": 1536,
                "batch_size": 32,
            }
        )
    assert exc_info.value.status_code == 422


def test_custom_path_must_start_with_slash() -> None:
    with pytest.raises(AppError):
        parse_embedding_config(
            {
                "vendor": "custom",
                "model": "m",
                "api_key": "k",
                "dimension": 768,
                "batch_size": 32,
                "base_url": "https://example.com",
                "path": "v1/embeddings",
                "request_mapping_query": {"input_field": "input"},
                "request_mapping_document": {"input_field": "input"},
                "response_mapping": {"embeddings_path": "data"},
            }
        )


def test_reject_kb_embedding_config_override() -> None:
    with pytest.raises(AppError) as exc_info:
        reject_embedding_config_override(
            {"embedding_config": {"vendor": "openai"}},
            source="Knowledge base config_overrides",
        )
    assert exc_info.value.status_code == 422


def test_retrieve_request_rejects_embedding_config_body() -> None:
    with pytest.raises(Exception) as exc_info:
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
    assert "embedding_config" in str(exc_info.value).lower()


def test_zhipu_embedding2_fixed_dimension() -> None:
    cfg = parse_embedding_config(
        {
            "vendor": "zhipu",
            "model": "embedding-2",
            "api_key": "k",
            "dimension": 1024,
            "batch_size": 32,
        }
    )
    assert cfg.dimension == 1024
    with pytest.raises(AppError):
        parse_embedding_config(
            {
                "vendor": "zhipu",
                "model": "embedding-2",
                "api_key": "k",
                "dimension": 2048,
                "batch_size": 32,
            }
        )


def test_cohere_v4_dimension_enum() -> None:
    parse_embedding_config(
        {
            "vendor": "cohere",
            "model": "embed-v4.0",
            "api_key": "k",
            "dimension": 512,
            "batch_size": 96,
        }
    )
    with pytest.raises(AppError):
        parse_embedding_config(
            {
                "vendor": "cohere",
                "model": "embed-v4.0",
                "api_key": "k",
                "dimension": 768,
                "batch_size": 96,
            }
        )


def test_dashscope_v2_fixed_dimension() -> None:
    parse_embedding_config(
        {
            "vendor": "dashscope",
            "model": "text-embedding-v2",
            "api_key": "k",
            "dimension": 1536,
            "batch_size": 25,
            "protocol_mode": "compatible",
        }
    )
    with pytest.raises(AppError):
        parse_embedding_config(
            {
                "vendor": "dashscope",
                "model": "text-embedding-v2",
                "api_key": "k",
                "dimension": 1024,
                "batch_size": 25,
                "protocol_mode": "compatible",
            }
        )


def test_batch_size_must_be_preset_choice() -> None:
    with pytest.raises(AppError):
        parse_embedding_config(
            {
                "vendor": "dashscope",
                "model": "text-embedding-v4",
                "api_key": "k",
                "dimension": 1024,
                "batch_size": 15,
                "protocol_mode": "compatible",
            }
        )
    parse_embedding_config(
        {
            "vendor": "dashscope",
            "model": "text-embedding-v4",
            "api_key": "k",
            "dimension": 1024,
            "batch_size": 10,
            "protocol_mode": "compatible",
        }
    )


def test_openai_v3_small_dimension_matryoshka() -> None:
    parse_embedding_config(
        {
            "vendor": "openai",
            "model": "text-embedding-3-small",
            "api_key": "k",
            "dimension": 512,
            "batch_size": 64,
        }
    )
    with pytest.raises(AppError):
        parse_embedding_config(
            {
                "vendor": "openai",
                "model": "text-embedding-3-small",
                "api_key": "k",
                "dimension": 768,
                "batch_size": 64,
            }
        )


@pytest.mark.parametrize(
    "payload",
    [
        {"vendor": "openai", "model": "text-embedding-3-small", "dimension": 1536, "batch_size": 64},
        {"vendor": "cohere", "model": "embed-multilingual-v3.0", "dimension": 1024, "batch_size": 96},
        {"vendor": "voyage", "model": "voyage-3", "dimension": 1024, "batch_size": 128},
        {"vendor": "jina", "model": "jina-embeddings-v3", "dimension": 1024, "batch_size": 128},
        {"vendor": "mistral", "model": "mistral-embed", "dimension": 1024, "batch_size": 128},
        {
            "vendor": "together",
            "model": "togethercomputer/m2-bert-80M-8k-retrieval",
            "dimension": 768,
            "batch_size": 128,
        },
        {
            "vendor": "dashscope",
            "model": "text-embedding-v4",
            "dimension": 1024,
            "batch_size": 10,
        },
        {
            "vendor": "siliconflow",
            "model": "BAAI/bge-large-en-v1.5",
            "dimension": 1024,
            "batch_size": 128,
        },
        {"vendor": "zhipu", "model": "embedding-3", "dimension": 1024, "batch_size": 64},
        {
            "vendor": "azure_openai",
            "model": "text-embedding-3-small",
            "dimension": 1536,
            "batch_size": 64,
        },
    ],
)
def test_named_embedding_vendors_allow_empty_api_key(payload: dict) -> None:
    cfg = parse_embedding_config(payload)
    assert cfg.api_key == ""
    cfg_empty = parse_embedding_config({**payload, "api_key": ""})
    assert cfg_empty.api_key == ""


def test_custom_embedding_allows_empty_api_key() -> None:
    cfg = parse_embedding_config(
        {
            "vendor": "custom",
            "model": "m",
            "dimension": 768,
            "batch_size": 32,
            "base_url": "https://example.com",
            "path": "/v1/embeddings",
            "request_mapping_query": {"input_field": "input"},
            "request_mapping_document": {"input_field": "input"},
            "response_mapping": {"embeddings_path": "data"},
        }
    )
    assert cfg.api_key == ""


def test_openai_headers_omit_authorization_without_key() -> None:
    from rebiu.providers.embedding.payloads import build_request_headers

    headers = build_request_headers({"vendor": "openai", "api_key": ""})
    assert "Authorization" not in headers
    azure = build_request_headers({"vendor": "azure_openai", "api_key": ""})
    assert "api-key" not in azure


def test_custom_headers_omit_placeholder_without_key() -> None:
    from rebiu.providers.embedding.custom import render_custom_headers

    headers = render_custom_headers(
        {
            "headers_template": {"Authorization": "Bearer {{api_key}}", "X-App": "rebiu"},
            "api_key": "",
        }
    )
    assert "Authorization" not in headers
    assert headers["X-App"] == "rebiu"


def test_merge_secret_empty_clears_api_key() -> None:
    from rebiu.services.config_resolver import merge_secret_updates

    cleared = merge_secret_updates({"api_key": "old", "model": "m"}, {"api_key": "", "model": "m"})
    assert cleared["api_key"] == ""
    kept = merge_secret_updates({"api_key": "old"}, {"api_key": "***"})
    assert kept["api_key"] == "old"


def test_reject_legacy_keys_helper() -> None:
    with pytest.raises(AppError):
        reject_legacy_embedding_keys({"provider": "openai_compat", "model": "x"})
