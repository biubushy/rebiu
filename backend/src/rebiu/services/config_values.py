# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
SystemConfig 字典字段解析与 rerank vendor preset 元数据。
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Literal

EMBEDDING_BATCH_SIZE_DEFAULT = 64
EMBEDDING_BATCH_SIZE_MAX = 256


def resolve_embedding_batch_size(cfg: dict[str, Any]) -> int:
    """运行时单次 embed 请求的 batch 条数（不超过 vendor max 与配置 batch_size）。"""
    raw = config_int(cfg, "batch_size", EMBEDDING_BATCH_SIZE_DEFAULT)
    vendor = str(cfg.get("vendor") or "")
    if vendor:
        cap = resolve_embedding_max_batch(cfg)
        return max(1, min(raw, cap))
    return max(1, min(raw, EMBEDDING_BATCH_SIZE_MAX))


def config_str(cfg: dict[str, Any], key: str, *, default: str | None = None) -> str:
    """读取必填或带默认值的字符串配置。"""
    value = cfg.get(key)
    if value is None or value == "":
        if default is not None:
            return default
        raise ValueError(f"SystemConfig missing required field: {key}")
    return str(value)


def config_secret(cfg: dict[str, Any]) -> str:
    """读取 API Key（仅存于数据库，初始化时由 .env 写入）。"""
    return str(cfg.get("api_key") or "")


def config_int(cfg: dict[str, Any], key: str, default: int) -> int:
    value = cfg.get(key)
    if value is None or value == "":
        return default
    return int(value)


def config_bool(cfg: dict[str, Any], key: str, default: bool) -> bool:
    value = cfg.get(key)
    if value is None:
        return default
    return bool(value)


RerankDialect = Literal[
    "cohere_like", "voyage", "dashscope", "zhipu", "cloudflare", "custom"
]

RERANK_VENDORS = frozenset(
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


@dataclass(frozen=True)
class VendorPreset:
    vendor: str
    dialect: RerankDialect
    default_base_url: str
    default_path: str
    max_documents: int
    top_field: str
    response_list_key: str
    index_field: str
    score_field: str


VENDOR_PRESETS: dict[str, VendorPreset] = {
    "cohere": VendorPreset(
        vendor="cohere",
        dialect="cohere_like",
        default_base_url="https://api.cohere.com",
        default_path="/v2/rerank",
        max_documents=1000,
        top_field="top_n",
        response_list_key="results",
        index_field="index",
        score_field="relevance_score",
    ),
    "voyage": VendorPreset(
        vendor="voyage",
        dialect="voyage",
        default_base_url="https://api.voyageai.com",
        default_path="/v1/rerank",
        max_documents=1000,
        top_field="top_k",
        response_list_key="data",
        index_field="index",
        score_field="relevance_score",
    ),
    "jina": VendorPreset(
        vendor="jina",
        dialect="cohere_like",
        default_base_url="https://api.jina.ai/v1",
        default_path="/rerank",
        max_documents=1000,
        top_field="top_n",
        response_list_key="results",
        index_field="index",
        score_field="relevance_score",
    ),
    "together": VendorPreset(
        vendor="together",
        dialect="cohere_like",
        default_base_url="https://api.together.ai/v1",
        default_path="/rerank",
        max_documents=1000,
        top_field="top_n",
        response_list_key="results",
        index_field="index",
        score_field="relevance_score",
    ),
    "dashscope": VendorPreset(
        vendor="dashscope",
        dialect="dashscope",
        default_base_url="https://dashscope.aliyuncs.com",
        default_path="/compatible-api/v1/reranks",
        max_documents=500,
        top_field="top_n",
        response_list_key="results",
        index_field="index",
        score_field="relevance_score",
    ),
    "siliconflow": VendorPreset(
        vendor="siliconflow",
        dialect="cohere_like",
        default_base_url="https://api.siliconflow.cn/v1",
        default_path="/v1/rerank",
        max_documents=1000,
        top_field="top_n",
        response_list_key="results",
        index_field="index",
        score_field="relevance_score",
    ),
    "zhipu": VendorPreset(
        vendor="zhipu",
        dialect="zhipu",
        default_base_url="https://open.bigmodel.cn",
        default_path="/api/paas/v4/rerank",
        max_documents=128,
        top_field="top_n",
        response_list_key="results",
        index_field="index",
        score_field="relevance_score",
    ),
    "cloudflare": VendorPreset(
        vendor="cloudflare",
        dialect="cloudflare",
        default_base_url="https://api.cloudflare.com/client/v4",
        default_path="/accounts/{account_id}/ai/run/{model}",
        max_documents=1000,
        top_field="top_k",
        response_list_key="response",
        index_field="id",
        score_field="score",
    ),
}


def get_vendor_preset(vendor: str) -> VendorPreset:
    preset = VENDOR_PRESETS.get(vendor)
    if preset is None:
        raise KeyError(f"unknown rerank vendor: {vendor}")
    return preset


def resolve_max_documents(config: dict[str, Any]) -> int:
    vendor = str(config.get("vendor") or "")
    if vendor == "custom":
        raw = config.get("max_documents", 500)
        return int(raw)
    return get_vendor_preset(vendor).max_documents


# --- Rerank UI / validation helpers (001-unify-rerank-adapter polish) ---

RERANK_MAX_DOCUMENTS_CHOICES: tuple[int, ...] = (
    1,
    2,
    4,
    8,
    16,
    32,
    64,
    128,
    256,
    500,
    512,
    1000,
)

RERANK_COHERE_MAX_TOKENS_PRESETS: frozenset[int] = frozenset({512, 1024, 2048, 4096})
RERANK_DASHSCOPE_MAX_TOKENS_PRESETS: frozenset[int] = frozenset({512, 1024, 2048, 4000})
RERANK_SF_BGE_MAX_CHUNKS_PRESETS: frozenset[int] = frozenset({256, 512, 1024, 2048})
RERANK_SF_BGE_OVERLAP_PRESETS: frozenset[int] = frozenset(
    {0, 8, 16, 24, 32, 40, 48, 56, 64, 72, 80}
)


def resolve_rerank_max_documents_choices() -> tuple[int, ...]:
    return RERANK_MAX_DOCUMENTS_CHOICES


def validate_rerank_max_documents(vendor: str, max_documents: int) -> None:
    if vendor != "custom":
        return
    choices = resolve_rerank_max_documents_choices()
    if max_documents not in choices:
        opts = ", ".join(str(n) for n in choices)
        raise ValueError(
            f"max_documents {max_documents} not in allowed choices for custom vendor; allowed: {opts}"
        )


def validate_rerank_max_tokens_per_doc(vendor: str, value: int) -> None:
    if vendor == "cohere":
        if value not in RERANK_COHERE_MAX_TOKENS_PRESETS:
            opts = ", ".join(str(n) for n in sorted(RERANK_COHERE_MAX_TOKENS_PRESETS))
            raise ValueError(
                f"max_tokens_per_doc {value} not allowed for cohere; allowed: {opts}"
            )
    elif vendor == "dashscope":
        if value not in RERANK_DASHSCOPE_MAX_TOKENS_PRESETS:
            opts = ", ".join(str(n) for n in sorted(RERANK_DASHSCOPE_MAX_TOKENS_PRESETS))
            raise ValueError(
                f"max_tokens_per_doc {value} not allowed for dashscope; allowed: {opts}"
            )


def is_siliconflow_bge_rerank_model(model: str) -> bool:
    m = str(model or "").lower()
    return "bge-reranker-v2-m3" in m or "bce-reranker-base" in m


def validate_siliconflow_bge_rerank_options(model: str, config: dict[str, Any]) -> None:
    has_chunk = config.get("max_chunks_per_doc") is not None
    has_overlap = config.get("overlap_tokens") is not None
    if not has_chunk and not has_overlap:
        return
    if not is_siliconflow_bge_rerank_model(model):
        raise ValueError(
            "max_chunks_per_doc and overlap_tokens are only supported for "
            "SiliconFlow BGE/bce rerank models"
        )
    if has_chunk:
        chunks = int(config["max_chunks_per_doc"])
        if chunks not in RERANK_SF_BGE_MAX_CHUNKS_PRESETS:
            opts = ", ".join(str(n) for n in sorted(RERANK_SF_BGE_MAX_CHUNKS_PRESETS))
            raise ValueError(f"max_chunks_per_doc {chunks} not allowed; allowed: {opts}")
    if has_overlap:
        overlap = int(config["overlap_tokens"])
        if overlap not in RERANK_SF_BGE_OVERLAP_PRESETS:
            opts = ", ".join(str(n) for n in sorted(RERANK_SF_BGE_OVERLAP_PRESETS))
            raise ValueError(f"overlap_tokens {overlap} not allowed; allowed: {opts}")


# --- Embedding vendor presets (002-unify-embedding-adapter) ---

EmbeddingDialect = Literal[
    "openai_like",
    "cohere_embed",
    "voyage",
    "dashscope",
    "azure_openai",
    "cloudflare",
    "custom",
]

EMBEDDING_VENDORS = frozenset(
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

_DASHSCOPE_EMBED_COMPATIBLE_PATH = "/compatible-mode/v1/embeddings"
_DASHSCOPE_EMBED_NATIVE_PATH = (
    "/api/v1/services/embeddings/text-embedding/text-embedding"
)


@dataclass(frozen=True)
class EmbeddingVendorPreset:
    vendor: str
    dialect: EmbeddingDialect
    default_base_url: str
    default_path: str
    max_batch: int
    dimensions_allowed: frozenset[int] | None = None
    purpose_query: str | None = None
    purpose_document: str | None = None
    response_list_key: str = "data"
    vector_field: str = "embedding"
    index_field: str = "index"


EMBEDDING_VENDOR_PRESETS: dict[str, EmbeddingVendorPreset] = {
    "openai": EmbeddingVendorPreset(
        vendor="openai",
        dialect="openai_like",
        default_base_url="https://api.openai.com/v1",
        default_path="/embeddings",
        max_batch=2048,
    ),
    "cohere": EmbeddingVendorPreset(
        vendor="cohere",
        dialect="cohere_embed",
        default_base_url="https://api.cohere.com",
        default_path="/v2/embed",
        max_batch=96,
        purpose_query="search_query",
        purpose_document="search_document",
        response_list_key="embeddings",
        vector_field="embedding",
        index_field="index",
    ),
    "voyage": EmbeddingVendorPreset(
        vendor="voyage",
        dialect="voyage",
        default_base_url="https://api.voyageai.com",
        default_path="/v1/embeddings",
        max_batch=128,
        purpose_query="query",
        purpose_document="document",
    ),
    "jina": EmbeddingVendorPreset(
        vendor="jina",
        dialect="openai_like",
        default_base_url="https://api.jina.ai/v1",
        default_path="/embeddings",
        max_batch=128,
    ),
    "mistral": EmbeddingVendorPreset(
        vendor="mistral",
        dialect="openai_like",
        default_base_url="https://api.mistral.ai/v1",
        default_path="/embeddings",
        max_batch=128,
    ),
    "together": EmbeddingVendorPreset(
        vendor="together",
        dialect="openai_like",
        default_base_url="https://api.together.ai/v1",
        default_path="/embeddings",
        max_batch=128,
    ),
    "dashscope": EmbeddingVendorPreset(
        vendor="dashscope",
        dialect="dashscope",
        default_base_url="https://dashscope.aliyuncs.com",
        default_path=_DASHSCOPE_EMBED_COMPATIBLE_PATH,
        max_batch=10,
        purpose_query="query",
        purpose_document="document",
    ),
    "siliconflow": EmbeddingVendorPreset(
        vendor="siliconflow",
        dialect="openai_like",
        default_base_url="https://api.siliconflow.cn/v1",
        default_path="/embeddings",
        max_batch=128,
    ),
    "zhipu": EmbeddingVendorPreset(
        vendor="zhipu",
        dialect="openai_like",
        default_base_url="https://open.bigmodel.cn",
        default_path="/api/paas/v4/embeddings",
        max_batch=64,
    ),
    "azure_openai": EmbeddingVendorPreset(
        vendor="azure_openai",
        dialect="azure_openai",
        default_base_url="https://example.openai.azure.com",
        default_path="/openai/v1/embeddings",
        max_batch=2048,
    ),
    "cloudflare": EmbeddingVendorPreset(
        vendor="cloudflare",
        dialect="cloudflare",
        default_base_url="https://api.cloudflare.com/client/v4",
        default_path="/accounts/{account_id}/ai/run/{model}",
        max_batch=100,
    ),
}


def get_embedding_vendor_preset(vendor: str) -> EmbeddingVendorPreset:
    preset = EMBEDDING_VENDOR_PRESETS.get(vendor)
    if preset is None:
        raise KeyError(f"unknown embedding vendor: {vendor}")
    return preset


def get_embedding_extra_allowed(vendor: str) -> frozenset[str]:
    if vendor == "jina":
        return frozenset({"normalized", "embedding_type", "task"})
    if vendor == "siliconflow":
        return frozenset({"encoding_format"})
    if vendor == "openai":
        return frozenset({"encoding_format", "user"})
    if vendor == "mistral":
        return frozenset({"encoding_format", "output_dtype"})
    if vendor == "together":
        return frozenset({"encoding_format"})
    return frozenset()


EMBEDDING_BATCH_SIZE_CHOICES: tuple[int, ...] = (
    1,
    2,
    4,
    8,
    10,
    16,
    20,
    25,
    32,
    64,
    96,
    128,
    256,
    512,
    1024,
    2048,
)

_VOYAGE_FLEX_DIMENSIONS = frozenset({256, 512, 1024, 2048})
_OPENAI_V3_SMALL_DIMENSIONS = frozenset({256, 512, 1024, 1536})
_OPENAI_V3_LARGE_DIMENSIONS = frozenset({256, 512, 1024, 1536, 2048, 3072})
_COHERE_V4_DIMENSIONS = frozenset({256, 512, 1024, 1536})
_DASHSCOPE_V4_DIMENSIONS = frozenset({64, 128, 256, 512, 768, 1024, 1536, 2048})
_DASHSCOPE_V3_DIMENSIONS = frozenset({64, 128, 256, 512, 768, 1024})
_QWEN37_DIMENSIONS = frozenset({256, 512, 768, 1024, 1536, 2048, 2560})
_SF_QWEN3_8B_DIMENSIONS = frozenset(
    {64, 128, 256, 512, 768, 1024, 1536, 2048, 2560, 4096}
)
_SF_QWEN3_4B_DIMENSIONS = frozenset(
    {64, 128, 256, 512, 768, 1024, 1536, 2048, 2560}
)
_SF_QWEN3_06B_DIMENSIONS = frozenset({64, 128, 256, 512, 768, 1024})
_CF_QWEN3_06B_DIMENSIONS = _SF_QWEN3_06B_DIMENSIONS
_ZHIPU_V3_DIMENSIONS = frozenset({256, 512, 1024, 2048})


def _model_key(model: str) -> str:
    return str(model or "").lower().strip()


def resolve_embedding_dimensions_allowed(vendor: str, model: str) -> frozenset[int] | None:
    """按 vendor+model 返回允许的 dimension 枚举；None 表示 custom / 无枚举约束。"""
    if vendor == "custom":
        return None
    m = _model_key(model)

    if vendor == "zhipu":
        if m == "embedding-2":
            return frozenset({1024})
        return _ZHIPU_V3_DIMENSIONS

    if vendor in ("openai", "azure_openai"):
        if "text-embedding-3-large" in m:
            return _OPENAI_V3_LARGE_DIMENSIONS
        if "text-embedding-3-small" in m:
            return _OPENAI_V3_SMALL_DIMENSIONS
        if "ada-002" in m:
            return frozenset({1536})
        return _OPENAI_V3_SMALL_DIMENSIONS

    if vendor == "cohere":
        if "embed-v4" in m:
            return _COHERE_V4_DIMENSIONS
        if "light" in m:
            return frozenset({384})
        return frozenset({1024})

    if vendor == "voyage":
        if m in {"voyage-3", "voyage-2", "voyage-finance-2", "voyage-law-2"}:
            return frozenset({1024})
        return _VOYAGE_FLEX_DIMENSIONS

    if vendor == "dashscope":
        if "qwen3.7" in m or "qwen3-7" in m:
            return _QWEN37_DIMENSIONS
        if "embedding-v4" in m:
            return _DASHSCOPE_V4_DIMENSIONS
        if "embedding-v3" in m:
            return _DASHSCOPE_V3_DIMENSIONS
        if "embedding-v2" in m or "embedding-v1" in m:
            return frozenset({1536})
        return _DASHSCOPE_V4_DIMENSIONS

    if vendor == "siliconflow":
        if "qwen3-embedding-8b" in m:
            return _SF_QWEN3_8B_DIMENSIONS
        if "qwen3-embedding-4b" in m:
            return _SF_QWEN3_4B_DIMENSIONS
        if "qwen3-embedding-0.6b" in m:
            return _SF_QWEN3_06B_DIMENSIONS
        return frozenset({1024})

    if vendor == "mistral":
        return frozenset({1024})

    if vendor == "together":
        return frozenset({768})

    if vendor == "jina":
        if "v2" in m:
            return frozenset({768})
        return frozenset({1024})

    if vendor == "cloudflare":
        if "qwen3-embedding" in m:
            return _CF_QWEN3_06B_DIMENSIONS
        if "bge-small" in m:
            return frozenset({384})
        if "bge-base" in m:
            return frozenset({768})
        if "embeddinggemma" in m:
            return frozenset({768})
        if "plamo-embedding" in m:
            return frozenset({2048})
        return frozenset({1024})

    preset = EMBEDDING_VENDOR_PRESETS.get(vendor)
    return preset.dimensions_allowed if preset else None


def resolve_embedding_default_dimension(vendor: str, model: str) -> int:
    allowed = resolve_embedding_dimensions_allowed(vendor, model)
    if allowed:
        if 1024 in allowed:
            return 1024
        return max(allowed)
    if vendor in EMBEDDING_VENDOR_PRESETS:
        default = EMBEDDING_VENDOR_PRESETS[vendor]
        if default.dimensions_allowed:
            return max(default.dimensions_allowed)
    return 1024


def resolve_embedding_batch_size_choices_from_cap(cap: int) -> tuple[int, ...]:
    """按单次请求条数上限返回可选 batch 档位（与调研文档 max 行数对齐）。"""
    cap = max(1, int(cap))
    choices = [n for n in EMBEDDING_BATCH_SIZE_CHOICES if n <= cap]
    if cap not in choices:
        choices.append(cap)
    return tuple(sorted(set(choices)))


def resolve_embedding_batch_size_choices(
    vendor: str,
    model: str,
    *,
    max_batch: int | None = None,
) -> tuple[int, ...]:
    if vendor == "custom":
        cap = max_batch if max_batch is not None else 64
    else:
        cap = resolve_embedding_max_batch({"vendor": vendor, "model": model})
    return resolve_embedding_batch_size_choices_from_cap(cap)


def resolve_embedding_default_batch_size(vendor: str, model: str) -> int:
    choices = resolve_embedding_batch_size_choices(vendor, model)
    if vendor == "dashscope":
        preferred = min(10, choices[-1])
        return preferred if preferred in choices else choices[-1]
    if vendor == "zhipu":
        preferred = min(32, choices[-1])
        return preferred if preferred in choices else choices[-1]
    preferred = min(64, choices[-1])
    return preferred if preferred in choices else choices[-1]


def _dashscope_max_batch_for_model(model: str) -> int:
    model_lower = model.lower()
    if "qwen3.7" in model_lower or "qwen3-7" in model_lower:
        return 20
    if "embedding-v4" in model_lower or "embedding-v3" in model_lower:
        return 10
    if "embedding-v2" in model_lower or "embedding-v1" in model_lower:
        return 25
    return 10


def _cloudflare_max_batch_for_model(model: str) -> int:
    model_lower = model.lower()
    if "qwen3-embedding" in model_lower:
        return 32
    if "bge-m3" in model_lower:
        return 32
    return 100


def resolve_embedding_max_batch(config: dict[str, Any]) -> int:
    vendor = str(config.get("vendor") or "")
    if vendor == "custom":
        return int(config.get("max_batch", 64))
    if vendor == "dashscope":
        model = str(config.get("model") or "")
        return _dashscope_max_batch_for_model(model)
    if vendor == "cloudflare":
        model = str(config.get("model") or "")
        return _cloudflare_max_batch_for_model(model)
    if not vendor:
        return EMBEDDING_BATCH_SIZE_MAX
    return get_embedding_vendor_preset(vendor).max_batch


def validate_embedding_dimension(vendor: str, model: str, dimension: int) -> None:
    if dimension <= 0:
        raise ValueError("dimension must be positive")
    if vendor == "custom":
        return
    allowed = resolve_embedding_dimensions_allowed(vendor, model)
    if allowed is not None and dimension not in allowed:
        opts = ", ".join(str(d) for d in sorted(allowed))
        raise ValueError(
            f"dimension {dimension} not allowed for {vendor} model {model}; allowed: {opts}"
        )


def validate_embedding_batch_size(
    vendor: str,
    model: str,
    batch_size: int,
    *,
    max_batch: int | None = None,
) -> None:
    if batch_size < 1:
        raise ValueError("batch_size must be at least 1")
    choices = resolve_embedding_batch_size_choices(
        vendor, model, max_batch=max_batch
    )
    if batch_size not in choices:
        opts = ", ".join(str(n) for n in choices)
        if vendor == "custom":
            raise ValueError(
                f"batch_size {batch_size} not in allowed choices for custom vendor; allowed: {opts}"
            )
        raise ValueError(
            f"batch_size {batch_size} not allowed for {vendor} model {model}; allowed: {opts}"
        )
