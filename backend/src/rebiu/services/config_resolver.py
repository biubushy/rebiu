# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
三级 effective config 解析：global(SystemConfig) → KB overrides → request overrides。
"""

from dataclasses import dataclass
from typing import Any

from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.db.models import SystemConfig
from rebiu.schemas.embedding_config import reject_embedding_config_override
from rebiu.schemas.rerank_config import reject_rerank_config_override
from rebiu.services.env_fallback import resolve_embedding_config, resolve_rerank_config

REBUILD_KB_OVERRIDE_KEYS = frozenset({"chunk_size", "chunk_overlap"})
REBUILD_SYSTEM_FIELDS = frozenset(
    {"embedding_config", "default_chunk_size", "default_chunk_overlap"}
)

SENSITIVE_CONFIG_KEYS = frozenset({"api_key", "secret", "password", "token"})


@dataclass(frozen=True)
class EffectiveConfig:
    embedding_config: dict
    rerank_config: dict
    chunk_size: int
    chunk_overlap: int
    chunk_top_n: int
    rerank_top_n: int
    doc_top_k: int
    max_return_bytes: int

    @property
    def top_k(self) -> int:
        return self.chunk_top_n


def _deep_merge(base: dict, override: dict | None) -> dict:
    if not override:
        return dict(base)
    merged = dict(base)
    for key, value in override.items():
        if isinstance(value, dict) and isinstance(merged.get(key), dict):
            merged[key] = _deep_merge(merged[key], value)
        else:
            merged[key] = value
    return merged


def resolve_effective_config(
    system_config: SystemConfig,
    kb_overrides: dict | None = None,
    request_overrides: dict | None = None,
) -> EffectiveConfig:
    """合并 global → kb → request 三级配置。"""
    kb = kb_overrides or {}
    req = request_overrides or {}

    reject_embedding_config_override(kb, source="Knowledge base config_overrides")
    reject_embedding_config_override(req, source="Request")
    reject_rerank_config_override(kb, source="Knowledge base config_overrides")
    reject_rerank_config_override(req, source="Request")

    embedding_config = resolve_embedding_config(system_config.embedding_config)
    rerank_config = resolve_rerank_config(system_config.rerank_config)

    chunk_size = int(req.get("chunk_size", kb.get("chunk_size", system_config.default_chunk_size)))
    chunk_overlap = int(
        req.get("chunk_overlap", kb.get("chunk_overlap", system_config.default_chunk_overlap))
    )
    chunk_top_n = int(
        req.get("top_k", req.get("chunk_top_n", kb.get("top_k", kb.get("chunk_top_n", system_config.default_chunk_top_n))))
    )
    rerank_top_n = int(
        req.get("rerank_top_n", kb.get("rerank_top_n", system_config.default_rerank_top_n))
    )
    doc_top_k = int(req.get("doc_top_k", kb.get("doc_top_k", system_config.default_doc_top_k)))
    max_return_bytes = int(
        req.get("max_return_bytes", kb.get("max_return_bytes", system_config.default_max_return_bytes))
    )
    rerank_top_n = min(rerank_top_n, chunk_top_n)

    return EffectiveConfig(
        embedding_config=embedding_config,
        rerank_config=rerank_config,
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        chunk_top_n=chunk_top_n,
        rerank_top_n=rerank_top_n,
        doc_top_k=doc_top_k,
        max_return_bytes=max_return_bytes,
    )


def kb_overrides_require_rebuild(
    old_overrides: dict | None,
    new_overrides: dict | None,
) -> bool:
    """KB config_overrides 变更是否需触发索引重建。"""
    old = old_overrides or {}
    new = new_overrides or {}
    for key in REBUILD_KB_OVERRIDE_KEYS:
        if old.get(key) != new.get(key):
            return True
    return False


def _embedding_rebuild_slice(cfg: dict | None) -> dict:
    """重建判定忽略 batch_size（仅影响向量化批大小，不改向量语义）。"""
    if not cfg:
        return {}
    sliced = dict(cfg)
    sliced.pop("batch_size", None)
    return sliced


def system_update_requires_rebuild(
    current: SystemConfig,
    updates: dict[str, Any],
) -> bool:
    """SystemConfig 更新是否需触发全部 KB 重建。"""
    if "embedding_config" in updates and _embedding_rebuild_slice(
        updates["embedding_config"]
    ) != _embedding_rebuild_slice(current.embedding_config):
        return True
    if "default_chunk_size" in updates and updates["default_chunk_size"] != current.default_chunk_size:
        return True
    if "default_chunk_overlap" in updates and updates["default_chunk_overlap"] != current.default_chunk_overlap:
        return True
    return False


def redact_secrets(value: Any) -> Any:
    """递归脱敏配置中的密钥字段。"""
    if isinstance(value, dict):
        redacted: dict[str, Any] = {}
        for key, item in value.items():
            if key in SENSITIVE_CONFIG_KEYS and item:
                redacted[key] = "***"
            elif key.endswith("_ref") and item:
                redacted[key] = str(item)
            else:
                redacted[key] = redact_secrets(item)
        return redacted
    if isinstance(value, list):
        return [redact_secrets(item) for item in value]
    return value


def merge_secret_updates(current: dict, incoming: dict) -> dict:
    """PUT 更新时：`***` 保留旧密钥；空字符串清空；缺省字段不改。"""
    merged = dict(current)
    for key, value in incoming.items():
        if isinstance(value, dict) and isinstance(merged.get(key), dict):
            merged[key] = merge_secret_updates(merged[key], value)
        elif key in SENSITIVE_CONFIG_KEYS and value == "***":
            continue
        else:
            merged[key] = value
    return merged
