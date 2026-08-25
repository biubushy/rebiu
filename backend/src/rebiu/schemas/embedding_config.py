# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""SystemConfig embedding_config: vendor 判别 union 与校验入口。"""

from __future__ import annotations

import re
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter, field_validator, model_validator

from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.services.config_values import (
    get_embedding_extra_allowed,
    resolve_embedding_batch_size_choices_from_cap,
    validate_embedding_batch_size,
    validate_embedding_dimension,
)

EMBEDDING_VENDOR_NAMES = frozenset(
    {
        "openai",
        "cohere",
        "voyage",
        "jina",
        "mistral",
        "together",
        "dashscope",
        "siliconflow",
        "zhipu",
        "azure_openai",
        "cloudflare",
        "custom",
    }
)

_VL_MODEL_PATTERN = re.compile(
    r"(?i)(^|[\-_/])(vl|vision|multimodal|mm[\-_]|clip|omni)"
)

TruncateMode = Literal["NONE", "START", "END"]


class _ExtraForbiddenBase(BaseModel):
    model_config = ConfigDict(extra="forbid")


def _reject_vl_model(model: str) -> str:
    if _VL_MODEL_PATTERN.search(model):
        raise ValueError("multimodal/vision/clip/omni embedding models are not supported in v1")
    return model


def is_vl_embedding_model(model: str) -> bool:
    """是否疑似多模态/视觉 embedding 模型 ID（spec FR-019）。"""
    return bool(_VL_MODEL_PATTERN.search(model))


def _validate_extra_keys(extra: dict[str, Any], allowed: frozenset[str]) -> None:
    unknown = set(extra) - allowed
    if unknown:
        names = ", ".join(sorted(unknown))
        raise ValueError(f"unknown extra keys: {names}")


class CustomPurposeMapping(_ExtraForbiddenBase):
    input_field: str = Field(min_length=1)
    model_field: str = "model"
    dimension_field: str | None = None
    fixed_body: dict[str, Any] = Field(default_factory=dict)


class CustomResponseMapping(_ExtraForbiddenBase):
    embeddings_path: str = Field(min_length=1)
    vector_field: str = "embedding"
    index_field: str = "index"


class _NamedEmbeddingBase(_ExtraForbiddenBase):
    model: str = Field(min_length=1)
    api_key: str = ""
    dimension: int = Field(gt=0)
    batch_size: int = Field(ge=1)
    base_url: str | None = None
    timeout_s: float = Field(default=60.0, gt=0, le=300)
    extra: dict[str, Any] = Field(default_factory=dict)

    @field_validator("model")
    @classmethod
    def _model_not_vl(cls, value: str) -> str:
        return _reject_vl_model(value)

    @model_validator(mode="after")
    def _validate_limits_and_extra(self) -> _NamedEmbeddingBase:
        vendor = str(getattr(self, "vendor", ""))
        validate_embedding_dimension(vendor, self.model, self.dimension)
        if vendor != "custom":
            validate_embedding_batch_size(vendor, self.model, self.batch_size)
        _validate_extra_keys(self.extra, get_embedding_extra_allowed(vendor))
        return self


class OpenAIEmbeddingConfig(_NamedEmbeddingBase):
    vendor: Literal["openai"] = "openai"


class CohereEmbeddingConfig(_NamedEmbeddingBase):
    vendor: Literal["cohere"] = "cohere"
    truncate: TruncateMode | None = None
    embedding_types: list[str] = Field(default_factory=lambda: ["float"])


class VoyageEmbeddingConfig(_NamedEmbeddingBase):
    vendor: Literal["voyage"] = "voyage"
    truncation: bool | None = None


class JinaEmbeddingConfig(_NamedEmbeddingBase):
    vendor: Literal["jina"] = "jina"


class MistralEmbeddingConfig(_NamedEmbeddingBase):
    vendor: Literal["mistral"] = "mistral"


class TogetherEmbeddingConfig(_NamedEmbeddingBase):
    vendor: Literal["together"] = "together"


class DashScopeEmbeddingConfig(_NamedEmbeddingBase):
    vendor: Literal["dashscope"] = "dashscope"
    protocol_mode: Literal["compatible", "native"] = "compatible"
    instruct: str | None = None

    @model_validator(mode="after")
    def _native_dense_only(self) -> DashScopeEmbeddingConfig:
        if self.protocol_mode != "native":
            return self
        for key in ("output_type", "sparse", "hybrid"):
            if key in self.extra:
                raise ValueError("dashscope native embedding v1 supports dense vectors only")
        return self


class SiliconFlowEmbeddingConfig(_NamedEmbeddingBase):
    vendor: Literal["siliconflow"] = "siliconflow"


class ZhipuEmbeddingConfig(_NamedEmbeddingBase):
    vendor: Literal["zhipu"] = "zhipu"


class AzureOpenAIEmbeddingConfig(_NamedEmbeddingBase):
    vendor: Literal["azure_openai"] = "azure_openai"
    api_version: str | None = None


PoolingMode = Literal["mean", "cls"]


class CloudflareEmbeddingConfig(_NamedEmbeddingBase):
    vendor: Literal["cloudflare"] = "cloudflare"
    account_id: str = Field(min_length=1)
    pooling: PoolingMode | None = None
    instruction: str | None = None
    truncate_inputs: bool | None = None


class CustomEmbeddingConfig(_NamedEmbeddingBase):
    vendor: Literal["custom"] = "custom"
    http_method: Literal["POST"] = "POST"
    path: str = Field(min_length=1)
    headers_template: dict[str, str] = Field(default_factory=dict)
    request_mapping_query: CustomPurposeMapping
    request_mapping_document: CustomPurposeMapping
    response_mapping: CustomResponseMapping
    max_batch: int = Field(default=64, ge=1, le=2048)

    @field_validator("path")
    @classmethod
    def _path_starts_with_slash(cls, value: str) -> str:
        if not value.startswith("/"):
            raise ValueError("path must start with /")
        return value

    @model_validator(mode="after")
    def _custom_batch_cap(self) -> CustomEmbeddingConfig:
        max_choices = resolve_embedding_batch_size_choices_from_cap(2048)
        if self.max_batch not in max_choices:
            opts = ", ".join(str(n) for n in max_choices)
            raise ValueError(
                f"max_batch {self.max_batch} not in allowed choices; allowed: {opts}"
            )
        validate_embedding_batch_size(
            "custom", self.model, self.batch_size, max_batch=self.max_batch
        )
        return self


EmbeddingConfig = Annotated[
    OpenAIEmbeddingConfig
    | CohereEmbeddingConfig
    | VoyageEmbeddingConfig
    | JinaEmbeddingConfig
    | MistralEmbeddingConfig
    | TogetherEmbeddingConfig
    | DashScopeEmbeddingConfig
    | SiliconFlowEmbeddingConfig
    | ZhipuEmbeddingConfig
    | AzureOpenAIEmbeddingConfig
    | CloudflareEmbeddingConfig
    | CustomEmbeddingConfig,
    Field(discriminator="vendor"),
]

_embedding_adapter: TypeAdapter[EmbeddingConfig] = TypeAdapter(EmbeddingConfig)


def reject_legacy_embedding_keys(data: dict[str, Any]) -> None:
    """拒绝无 vendor / 旧 provider / openai_compat 的 embedding 配置（spec FR-010）。"""
    if "provider" in data:
        provider = str(data["provider"]).lower()
        if provider == "openai_compat":
            raise AppError(
                ErrorCode.VALIDATION_ERROR,
                "embedding_config openai_compat is removed; reconfigure with a named vendor",
                status_code=422,
            )
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "embedding_config.provider is deprecated; use vendor",
            status_code=422,
        )
    vendor = data.get("vendor")
    if vendor is not None and str(vendor).lower() == "openai_compat":
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "embedding_config vendor openai_compat is removed; reconfigure with a named vendor",
            status_code=422,
        )
    if "vendor" not in data:
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "embedding_config.vendor is required; reconfigure with the named vendor schema",
            status_code=422,
        )


def parse_embedding_config(data: dict[str, Any]) -> EmbeddingConfig:
    """校验并解析 embedding_config dict；失败抛 AppError 422。"""
    reject_legacy_embedding_keys(data)
    try:
        return _embedding_adapter.validate_python(data)
    except AppError:
        raise
    except Exception as exc:
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            f"Invalid embedding_config: {exc}",
            status_code=422,
        ) from exc


def dump_embedding_config(config: EmbeddingConfig) -> dict[str, Any]:
    """序列化为可持久化 JSON dict。"""
    return config.model_dump(mode="json", exclude_none=True)


def reject_embedding_config_override(data: dict[str, Any], *, source: str) -> None:
    """拒绝 KB / 请求级 embedding_config 覆盖（spec FR-013）。"""
    if "embedding_config" in data:
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            f"{source} must not include embedding_config; configure embedding in system settings only",
            status_code=422,
        )
