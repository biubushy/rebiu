# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""API Key schemas。"""

import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class ApiKeyCreate(BaseModel):
    name: str = Field(min_length=1, max_length=128)
    rate_limit_per_minute: int | None = Field(default=None, ge=1, le=10000)


class ApiKeyUpdate(BaseModel):
    enabled: bool | None = None
    rate_limit_per_minute: int | None = Field(default=None, ge=1, le=10000)


class ApiKeyCreatedOut(BaseModel):
    id: uuid.UUID
    key: str
    key_prefix: str
    knowledge_base_id: uuid.UUID


class ApiKeyOut(BaseModel):
    id: uuid.UUID
    knowledge_base_id: uuid.UUID
    name: str
    key_prefix: str
    enabled: bool
    rate_limit_per_minute: int | None
    total_requests: int
    last_used_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}


class ApiKeyListOut(BaseModel):
    items: list[ApiKeyOut]
    total: int
