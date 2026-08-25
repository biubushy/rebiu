# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""统一错误码与 HTTP 异常映射。"""

from enum import Enum

import httpx
from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse


class ErrorCode(str, Enum):
    INTERNAL_ERROR = "INTERNAL_ERROR"
    UNAUTHORIZED = "UNAUTHORIZED"
    FORBIDDEN = "FORBIDDEN"
    NOT_FOUND = "NOT_FOUND"
    VALIDATION_ERROR = "VALIDATION_ERROR"
    QUERY_REQUIRED = "QUERY_REQUIRED"
    KNOWLEDGE_BASE_UNAVAILABLE = "KNOWLEDGE_BASE_UNAVAILABLE"
    SERVICE_UNAVAILABLE = "SERVICE_UNAVAILABLE"
    RATE_LIMITED = "RATE_LIMITED"
    RERANK_FAILED = "RERANK_FAILED"
    EMBEDDING_FAILED = "EMBEDDING_FAILED"
    MCP_GATEWAY_DISABLED = "MCP_GATEWAY_DISABLED"
    DEMO_MODE_BLOCKED = "DEMO_MODE_BLOCKED"


class AppError(Exception):
    def __init__(
        self,
        code: ErrorCode,
        message: str,
        *,
        status_code: int = 400,
        details: dict | None = None,
    ) -> None:
        self.code = code
        self.message = message
        self.status_code = status_code
        self.details = details or {}
        super().__init__(message)


def rerank_document_limit_error(vendor: str, count: int, limit: int) -> AppError:
    """召回送入 rerank 的文档数超过运营商上限（fail-closed，不截断）。"""
    return AppError(
        ErrorCode.RERANK_FAILED,
        f"Rerank document count {count} exceeds vendor {vendor} limit {limit}",
        status_code=400,
        details={
            "vendor": vendor,
            "category": "document_limit",
            "count": count,
            "limit": limit,
        },
    )


def rerank_failure_from_exception(vendor: str, exc: Exception) -> AppError:
    """将 rerank 上游/解析异常映射为不含凭据的 AppError（spec FR-016/FR-017）。"""
    if isinstance(exc, AppError):
        return exc
    if isinstance(exc, httpx.HTTPStatusError):
        upstream_status = exc.response.status_code
        return AppError(
            ErrorCode.RERANK_FAILED,
            f"Rerank upstream error for vendor {vendor}: HTTP {upstream_status}",
            status_code=502 if upstream_status >= 500 else 400,
            details={
                "vendor": vendor,
                "category": "upstream_http",
                "upstream_status": upstream_status,
            },
        )
    if isinstance(exc, httpx.TimeoutException):
        return AppError(
            ErrorCode.RERANK_FAILED,
            f"Rerank upstream timeout for vendor {vendor}",
            status_code=504,
            details={"vendor": vendor, "category": "timeout"},
        )
    if isinstance(exc, ValueError):
        return AppError(
            ErrorCode.RERANK_FAILED,
            f"Rerank response parse error for vendor {vendor}",
            status_code=502,
            details={"vendor": vendor, "category": "parse_error"},
        )
    return AppError(
        ErrorCode.RERANK_FAILED,
        f"Rerank failed for vendor {vendor}",
        status_code=502,
        details={"vendor": vendor, "category": "unknown"},
    )


def embedding_failure_from_exception(vendor: str, exc: Exception) -> AppError:
    """将 embedding 上游/解析异常映射为不含凭据的 AppError（spec FR-016/FR-017）。"""
    if isinstance(exc, AppError):
        return exc
    if isinstance(exc, httpx.HTTPStatusError):
        upstream_status = exc.response.status_code
        return AppError(
            ErrorCode.EMBEDDING_FAILED,
            f"Embedding upstream error for vendor {vendor}: HTTP {upstream_status}",
            status_code=502 if upstream_status >= 500 else 400,
            details={
                "vendor": vendor,
                "category": "upstream_http",
                "upstream_status": upstream_status,
            },
        )
    if isinstance(exc, httpx.TimeoutException):
        return AppError(
            ErrorCode.EMBEDDING_FAILED,
            f"Embedding upstream timeout for vendor {vendor}",
            status_code=504,
            details={"vendor": vendor, "category": "timeout"},
        )
    if isinstance(exc, ValueError):
        return AppError(
            ErrorCode.EMBEDDING_FAILED,
            f"Embedding response parse error for vendor {vendor}",
            status_code=502,
            details={"vendor": vendor, "category": "parse_error"},
        )
    return AppError(
        ErrorCode.EMBEDDING_FAILED,
        f"Embedding failed for vendor {vendor}",
        status_code=502,
        details={"vendor": vendor, "category": "unknown"},
    )


def app_error_handler(_request: Request, exc: AppError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": {
                "code": exc.code.value,
                "message": exc.message,
                "details": exc.details,
            }
        },
    )


def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
    code = ErrorCode.INTERNAL_ERROR
    if exc.status_code == 401:
        code = ErrorCode.UNAUTHORIZED
    elif exc.status_code == 403:
        code = ErrorCode.FORBIDDEN
    elif exc.status_code == 404:
        code = ErrorCode.NOT_FOUND
    elif exc.status_code == 429:
        code = ErrorCode.RATE_LIMITED
    elif exc.status_code == 503:
        code = ErrorCode.SERVICE_UNAVAILABLE
    detail = exc.detail if isinstance(exc.detail, str) else str(exc.detail)
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": code.value, "message": detail, "details": {}}},
    )
