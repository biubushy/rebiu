# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""知识库 config_overrides 校验与规范化（相对 SystemConfig 全局默认）。"""

from __future__ import annotations

from typing import Any

from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.schemas.embedding_config import reject_embedding_config_override

ALLOWED_KB_OVERRIDE_KEYS = frozenset(
    {
        "chunk_size",
        "chunk_overlap",
        "chunk_top_n",
        "rerank_top_n",
        "doc_top_k",
        "max_return_bytes",
    }
)

_INT_BOUNDS: dict[str, tuple[int, int]] = {
    "chunk_size": (64, 8192),
    "chunk_overlap": (0, 1024),
    "chunk_top_n": (1, 200),
    "rerank_top_n": (1, 200),
    "doc_top_k": (1, 20),
    "max_return_bytes": (1024, 50 * 1024 * 1024),
}


def normalize_kb_config_overrides(raw: dict | None) -> dict | None:
    """剔除未知键、校验数值范围；空 dict 视为 None（使用全局默认）。"""
    if raw is None:
        return None
    if not isinstance(raw, dict):
        raise AppError(ErrorCode.VALIDATION_ERROR, "config_overrides must be an object", status_code=422)

    reject_embedding_config_override(raw, source="Knowledge base config_overrides")

    cleaned: dict[str, Any] = {}
    for key, value in raw.items():
        if key not in ALLOWED_KB_OVERRIDE_KEYS:
            raise AppError(
                ErrorCode.VALIDATION_ERROR,
                f"Unsupported config_overrides key: {key}",
                status_code=422,
            )
        if value is None or value == "":
            continue
        lo, hi = _INT_BOUNDS[key]
        try:
            num = int(value)
        except (TypeError, ValueError) as exc:
            raise AppError(
                ErrorCode.VALIDATION_ERROR,
                f"config_overrides.{key} must be an integer",
                status_code=422,
            ) from exc
        if num < lo or num > hi:
            raise AppError(
                ErrorCode.VALIDATION_ERROR,
                f"config_overrides.{key} must be between {lo} and {hi}",
                status_code=422,
            )
        cleaned[key] = num

    return cleaned or None
