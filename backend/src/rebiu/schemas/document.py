# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Document Pydantic schemas。"""

import uuid
from datetime import datetime

from pydantic import BaseModel, Field

from rebiu.db.models.enums import DocumentStatus


class DocumentOut(BaseModel):
    id: uuid.UUID
    knowledge_base_id: uuid.UUID
    relative_path: str
    filename: str
    content_hash: str
    mime_type: str
    file_size_bytes: int
    status: DocumentStatus
    error_message: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DocumentListOut(BaseModel):
    items: list[DocumentOut]
    total: int
    page: int
    page_size: int


class SkippedUpload(BaseModel):
    path: str
    reason: str


class UploadResponse(BaseModel):
    accepted: int
    skipped: int
    skipped_reasons: list[SkippedUpload]
    documents: list[DocumentOut]


class DocumentUpdate(BaseModel):
    relative_path: str | None = Field(default=None, min_length=1, max_length=1024)
    filename: str | None = Field(default=None, min_length=1, max_length=512)


class DocumentRetryOut(BaseModel):
    document: DocumentOut
    resume_step: str
    message: str


class MoveDocumentRequest(BaseModel):
    relative_path: str = Field(min_length=1, max_length=1024)
    filename: str | None = Field(default=None, max_length=512)


class MovePrefixRequest(BaseModel):
    source_prefix: str = Field(min_length=1, max_length=1024)
    target_prefix: str = Field(max_length=1024)


class MovePrefixSyncResponse(BaseModel):
    mode: str = "sync"
    updated_count: int
    documents: list[str]


class MovePrefixAsyncResponse(BaseModel):
    mode: str = "async"
    job_id: str
    total: int


class PathMigrationJobOut(BaseModel):
    job_id: str
    status: str
    processed: int = 0
    total: int = 0
    error_message: str | None = None


class DeleteByPrefixOut(BaseModel):
    deleted_count: int
    deleted_ids: list[str]
