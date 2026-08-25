# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Retrieval API Pydantic schemas。"""

import uuid

from typing import Any

from pydantic import BaseModel, Field, field_validator, model_validator


class RetrieveRequest(BaseModel):
    query: str
    top_k: int | None = Field(default=None, ge=1, le=200)
    rerank_top_n: int | None = Field(default=None, ge=1)

    @model_validator(mode="before")
    @classmethod
    def reject_config_overrides(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if "rerank_config" in data:
                raise ValueError(
                    "rerank_config override is not allowed; configure rerank in system settings only"
                )
            if "embedding_config" in data:
                raise ValueError(
                    "embedding_config override is not allowed; configure embedding in system settings only"
                )
        return data

    @field_validator("query")
    @classmethod
    def query_not_blank(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("query must not be empty")
        return trimmed


class RetrieveParameters(BaseModel):
    top_k: int
    rerank_top_n: int


class RetrievedChunkOut(BaseModel):
    chunk_id: uuid.UUID
    document_id: uuid.UUID
    filename: str
    relative_path: str
    score: float
    char_start: int
    char_end: int
    structure_path: str
    text: str


class RetrieveMeta(BaseModel):
    total_chunks_searched: int
    total_chunks_reranked: int
    total_documents_matched: int
    latency_ms: int
    trace_id: str


class RetrieveResponse(BaseModel):
    query: str
    knowledge_base_id: uuid.UUID
    knowledge_base_name: str
    parameters: RetrieveParameters
    chunks: list[RetrievedChunkOut]
    document_ids: list[uuid.UUID]
    meta: RetrieveMeta
