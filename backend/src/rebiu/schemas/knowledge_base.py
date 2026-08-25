# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Admin / KB Pydantic schemas。"""

import uuid
from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from rebiu.db.models.enums import KnowledgeBaseStatus


class KnowledgeBaseCreate(BaseModel):
    name: str = Field(min_length=1, max_length=128)
    description: str | None = None
    config_overrides: dict | None = None


class KnowledgeBaseUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=128)
    description: str | None = None
    config_overrides: dict | None = None
    status: KnowledgeBaseStatus | None = None

    @field_validator("status")
    @classmethod
    def open_api_status_values(cls, value: KnowledgeBaseStatus | None) -> KnowledgeBaseStatus | None:
        if value is None:
            return value
        if value == KnowledgeBaseStatus.REBUILDING:
            raise ValueError("status cannot be set to rebuilding via PATCH")
        allowed = {
            KnowledgeBaseStatus.DISABLED,
            KnowledgeBaseStatus.READY,
            KnowledgeBaseStatus.EMPTY,
        }
        if value not in allowed:
            raise ValueError("status must be disabled, ready, or empty for open API control")
        return value


class KnowledgeBaseOut(BaseModel):
    id: uuid.UUID
    name: str
    description: str | None
    status: KnowledgeBaseStatus
    config_overrides: dict | None
    qdrant_collection: str
    document_count: int
    ready_document_count: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class KnowledgeBaseListOut(BaseModel):
    items: list[KnowledgeBaseOut]
    total: int
