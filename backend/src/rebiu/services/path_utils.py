# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""虚拟目录 relative_path 规范化与拼接（POSIX）。"""

import re

_CONTROL_IN_SEGMENT = re.compile(r"[\x00-\x1f\x7f]")


class PathValidationError(ValueError):
    """路径不合法时抛出。"""


def normalize_path(path: str) -> str:
    """
    规范化逻辑路径：空串表示根；禁止 leading/trailing `/`、空段、`..`、段内控制字符。
    """
    if path is None:
        raise PathValidationError("path must not be null")
    trimmed = path.strip()
    if not trimmed:
        return ""
    if trimmed.startswith("/") or trimmed.endswith("/"):
        raise PathValidationError("path must not have leading or trailing slashes")
    if "//" in trimmed:
        raise PathValidationError("path must not contain empty segments")
    segments = trimmed.split("/")
    for segment in segments:
        if not segment:
            raise PathValidationError("path must not contain empty segments")
        if segment == "..":
            raise PathValidationError("path must not contain '..'")
        if _CONTROL_IN_SEGMENT.search(segment):
            raise PathValidationError("path segment contains control characters")
    return "/".join(segments)


def join_path(base: str, *segments: str) -> str:
    """拼接并 normalize；base 可为空（根）。"""
    parts: list[str] = []
    if base:
        parts.append(normalize_path(base))
    for segment in segments:
        if segment is None:
            raise PathValidationError("segment must not be null")
        parts.append(normalize_path(segment))
    combined = "/".join(parts)
    return normalize_path(combined) if combined else ""


def replace_prefix(relative_path: str, source_prefix: str, target_prefix: str) -> str:
    """将 relative_path 上的 source_prefix 替换为 target_prefix（均经 normalize）。"""
    path = normalize_path(relative_path)
    source = normalize_path(source_prefix)
    target = normalize_path(target_prefix)
    if not source:
        raise PathValidationError("source_prefix must not be empty")
    if path == source:
        return target
    prefix = source + "/"
    if path.startswith(prefix):
        suffix = path[len(prefix) :]
        return join_path(target, suffix) if suffix else target
    raise PathValidationError("relative_path does not start with source_prefix")


def escape_like_pattern(value: str) -> str:
    """转义 SQL LIKE 通配符。"""
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
