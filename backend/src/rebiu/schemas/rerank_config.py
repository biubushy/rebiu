# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""SystemConfig rerank_config: vendor 判别 union 与校验入口。"""

from __future__ import annotations

import re
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter, field_validator, model_validator

from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.services.config_values import (
    validate_rerank_max_documents,
    validate_rerank_max_tokens_per_doc,
    validate_siliconflow_bge_rerank_options,
)

RERANK_VENDOR_NAMES = frozenset(
    {
        "cohere",
        "voyage",
        "jina",
        "together",
        "dashscope",
        "siliconflow",
        "zhipu",
        "cloudflare",
        "custom",
    }
)

_VL_MODEL_PATTERN = re.compile(r"(?i)(^|[\-_/])(vl|vision|multimodal|mm[\-_])")


class _ExtraForbiddenBase(BaseModel):
    model_config = ConfigDict(extra="forbid")


def _reject_vl_model(model: str) -> str:
    if _VL_MODEL_PATTERN.search(model):
        raise ValueError("multimodal/vision rerank models are not supported in v1")
    return model


def is_vl_rerank_model(model: str) -> bool:
    """是否疑似多模态/视觉 rerank 模型 ID（spec FR-019）。"""
    return bool(_VL_MODEL_PATTERN.search(model))


def _validate_extra_keys(extra: dict[str, Any], allowed: frozenset[str]) -> None:
    unknown = set(extra) - allowed
    if unknown:
        names = ", ".join(sorted(unknown))
        raise ValueError(f"unknown extra keys: {names}")


class CustomRequestMapping(_ExtraForbiddenBase):
    query_field: str = Field(min_length=1)
    documents_field: str = Field(min_length=1)
    top_n_field: str | None = None
    model_field: str = "model"
    fixed_body: dict[str, Any] = Field(default_factory=dict)
    return_documents_field: str | None = None


class CustomResponseMapping(_ExtraForbiddenBase):
    results_path: str = Field(min_length=1)
    index_field: str = "index"
    score_field: str = "relevance_score"


class _NamedVendorBase(_ExtraForbiddenBase):
    model: str = Field(min_length=1)
    api_key: str = ""
    base_url: str | None = None
    timeout_s: float = Field(default=30.0, gt=0, le=300)
    extra: dict[str, Any] = Field(default_factory=dict)

    @field_validator("model")
    @classmethod
    def _model_not_vl(cls, value: str) -> str:
        return _reject_vl_model(value)


class CohereRerankConfig(_NamedVendorBase):
    vendor: Literal["cohere"] = "cohere"
    max_tokens_per_doc: int | None = Field(default=None, ge=1, le=8192)

    @model_validator(mode="after")
    def _cohere_limits(self) -> CohereRerankConfig:
        if self.max_tokens_per_doc is not None:
            validate_rerank_max_tokens_per_doc("cohere", self.max_tokens_per_doc)
        _validate_extra_keys(self.extra, frozenset())
        return self


class VoyageRerankConfig(_NamedVendorBase):
    vendor: Literal["voyage"] = "voyage"
    truncation: bool | None = None

    @model_validator(mode="after")
    def _extra_keys(self) -> VoyageRerankConfig:
        _validate_extra_keys(self.extra, frozenset())
        return self


class JinaRerankConfig(_NamedVendorBase):
    vendor: Literal["jina"] = "jina"

    @model_validator(mode="after")
    def _extra_keys(self) -> JinaRerankConfig:
        _validate_extra_keys(self.extra, frozenset())
        return self


class TogetherRerankConfig(_NamedVendorBase):
    vendor: Literal["together"] = "together"

    @model_validator(mode="after")
    def _extra_keys(self) -> TogetherRerankConfig:
        _validate_extra_keys(self.extra, frozenset({"rank_fields"}))
        return self


class DashScopeRerankConfig(_NamedVendorBase):
    vendor: Literal["dashscope"] = "dashscope"
    protocol_mode: Literal["compatible", "native"] = "compatible"
    instruct: str | None = None
    max_tokens_per_doc: int | None = Field(default=None, ge=1, le=4000)

    @model_validator(mode="after")
    def _dashscope_limits(self) -> DashScopeRerankConfig:
        if self.max_tokens_per_doc is not None:
            validate_rerank_max_tokens_per_doc("dashscope", self.max_tokens_per_doc)
        _validate_extra_keys(self.extra, frozenset())
        return self


class SiliconFlowRerankConfig(_NamedVendorBase):
    vendor: Literal["siliconflow"] = "siliconflow"
    instruction: str | None = None
    max_chunks_per_doc: int | None = Field(default=None, ge=1)
    overlap_tokens: int | None = Field(default=None, ge=0, le=80)

    @model_validator(mode="after")
    def _siliconflow_limits(self) -> SiliconFlowRerankConfig:
        validate_siliconflow_bge_rerank_options(
            self.model,
            {
                "max_chunks_per_doc": self.max_chunks_per_doc,
                "overlap_tokens": self.overlap_tokens,
            },
        )
        _validate_extra_keys(self.extra, frozenset())
        return self


class ZhipuRerankConfig(_NamedVendorBase):
    vendor: Literal["zhipu"] = "zhipu"

    @model_validator(mode="after")
    def _extra_keys(self) -> ZhipuRerankConfig:
        _validate_extra_keys(self.extra, frozenset())
        return self


class CloudflareRerankConfig(_NamedVendorBase):
    vendor: Literal["cloudflare"] = "cloudflare"
    account_id: str = Field(min_length=1)

    @model_validator(mode="after")
    def _extra_keys(self) -> CloudflareRerankConfig:
        _validate_extra_keys(self.extra, frozenset())
        return self


class CustomRerankConfig(_NamedVendorBase):
    vendor: Literal["custom"] = "custom"
    http_method: Literal["POST"] = "POST"
    path: str = Field(min_length=1)
    headers_template: dict[str, str] = Field(default_factory=dict)
    request_mapping: CustomRequestMapping
    response_mapping: CustomResponseMapping
    max_documents: int = Field(default=500, ge=1, le=1000)

    @field_validator("path")
    @classmethod
    def _path_starts_with_slash(cls, value: str) -> str:
        if not value.startswith("/"):
            raise ValueError("path must start with /")
        return value

    @model_validator(mode="after")
    def _custom_limits(self) -> CustomRerankConfig:
        validate_rerank_max_documents("custom", self.max_documents)
        _validate_extra_keys(self.extra, frozenset())
        return self


RerankConfig = Annotated[
    CohereRerankConfig
    | VoyageRerankConfig
    | JinaRerankConfig
    | TogetherRerankConfig
    | DashScopeRerankConfig
    | SiliconFlowRerankConfig
    | ZhipuRerankConfig
    | CloudflareRerankConfig
    | CustomRerankConfig,
    Field(discriminator="vendor"),
]

_rerank_adapter: TypeAdapter[RerankConfig] = TypeAdapter(RerankConfig)


def reject_legacy_rerank_keys(data: dict[str, Any]) -> None:
    """拒绝旧 provider / openai_compat 键（spec FR-010）。"""
    if "provider" in data:
        provider = str(data["provider"]).lower()
        if provider == "openai_compat":
            raise AppError(
                ErrorCode.VALIDATION_ERROR,
                "rerank_config openai_compat is removed; reconfigure with a named vendor",
                status_code=422,
            )
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "rerank_config.provider is deprecated; use vendor",
            status_code=422,
        )
    vendor = data.get("vendor")
    if vendor is not None and str(vendor).lower() == "openai_compat":
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "rerank_config vendor openai_compat is removed; reconfigure with a named vendor",
            status_code=422,
        )


def parse_rerank_config(data: dict[str, Any]) -> RerankConfig:
    """校验并解析 rerank_config dict；失败抛 AppError 422。"""
    reject_legacy_rerank_keys(data)
    try:
        return _rerank_adapter.validate_python(data)
    except AppError:
        raise
    except Exception as exc:
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            f"Invalid rerank_config: {exc}",
            status_code=422,
        ) from exc


def dump_rerank_config(config: RerankConfig) -> dict[str, Any]:
    """序列化为可持久化 JSON dict。"""
    return config.model_dump(mode="json", exclude_none=True)


def reject_rerank_config_override(data: dict[str, Any], *, source: str) -> None:
    """拒绝 KB / 请求级 rerank_config 覆盖（spec FR-013）。"""
    if "rerank_config" in data:
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            f"{source} must not include rerank_config; configure rerank in system settings only",
            status_code=422,
        )
