# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""各 vendor embedding 请求体与 URL 构造（async/sync 共用）。"""

from __future__ import annotations

from typing import Any, Literal
from urllib.parse import urlencode

from rebiu.providers.embedding.endpoints import resolve_effective_base_url, resolve_effective_path
from rebiu.services.config_values import get_embedding_vendor_preset

EmbedPurpose = Literal["query", "document"]


def resolve_embed_url(config: dict[str, Any]) -> str:
    base = resolve_effective_base_url(config)
    path = resolve_effective_path(config)
    url = f"{base}{path}"
    if str(config.get("vendor")) == "azure_openai":
        api_version = config.get("api_version")
        if api_version:
            sep = "&" if "?" in url else "?"
            url = f"{url}{sep}{urlencode({'api-version': api_version})}"
    return url


def build_request_headers(config: dict[str, Any]) -> dict[str, str]:
    vendor = str(config["vendor"])
    if vendor == "custom":
        from rebiu.providers.embedding.custom import render_custom_headers

        return render_custom_headers(config)
    api_key = str(config.get("api_key") or "")
    headers = {"Content-Type": "application/json"}
    if vendor == "azure_openai":
        if api_key:
            headers["api-key"] = api_key
    elif api_key:
        headers["Authorization"] = f"Bearer {api_key}"
    return headers


def _purpose_input_type(config: dict[str, Any], purpose: EmbedPurpose) -> str | None:
    preset = get_embedding_vendor_preset(str(config["vendor"]))
    if purpose == "query":
        return preset.purpose_query
    return preset.purpose_document


def build_request_body(
    config: dict[str, Any],
    texts: list[str],
    *,
    purpose: EmbedPurpose,
) -> dict[str, Any]:
    vendor = str(config["vendor"])
    if vendor == "custom":
        from rebiu.providers.embedding.custom import build_custom_request_body

        return build_custom_request_body(config, texts, purpose=purpose)
    model = config["model"]
    dimension = int(config["dimension"])

    if vendor == "cohere":
        body: dict[str, Any] = {
            "model": model,
            "texts": texts,
            "input_type": _purpose_input_type(config, purpose),
            "output_dimension": dimension,
            "embedding_types": list(config.get("embedding_types") or ["float"]),
        }
        if config.get("truncate"):
            body["truncate"] = config["truncate"]
        return body

    if vendor == "voyage":
        body = {
            "model": model,
            "input": texts,
            "input_type": _purpose_input_type(config, purpose),
            "output_dimension": dimension,
        }
        if config.get("truncation") is not None:
            body["truncation"] = bool(config["truncation"])
        return body

    if vendor == "dashscope":
        protocol = str(config.get("protocol_mode") or "compatible")
        if protocol == "native":
            parameters: dict[str, Any] = {
                "text_type": _purpose_input_type(config, purpose) or "document",
                "dimension": dimension,
                "output_type": "dense",
            }
            if config.get("instruct"):
                parameters["instruct"] = config["instruct"]
            return {
                "model": model,
                "input": {"texts": texts},
                "parameters": parameters,
            }
        return {"model": model, "input": texts, "dimensions": dimension}

    # openai_like + azure_openai + mistral (output_dimension) handled below
    if vendor == "mistral":
        return {
            "model": model,
            "input": texts,
            "output_dimension": dimension,
        }

    extra = config.get("extra") or {}
    body = {"model": model, "input": texts, "dimensions": dimension}
    encoding_format = extra.get("encoding_format")
    if encoding_format:
        body["encoding_format"] = encoding_format
    return body


def response_parse_options(config: dict[str, Any]) -> dict[str, str]:
    vendor = str(config["vendor"])
    if vendor == "custom":
        resp = dict(config.get("response_mapping") or {})
        return {
            "embeddings_path": str(resp["embeddings_path"]),
            "vector_field": str(resp.get("vector_field") or "embedding"),
            "index_field": str(resp.get("index_field") or "index"),
        }
    if vendor == "cohere":
        return {
            "embeddings_path": "embeddings",
            "vector_field": "embedding",
            "index_field": "index",
        }
    preset = get_embedding_vendor_preset(vendor)
    return {
        "embeddings_path": preset.response_list_key,
        "vector_field": preset.vector_field,
        "index_field": preset.index_field,
    }
