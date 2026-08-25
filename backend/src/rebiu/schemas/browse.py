# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Admin browse / search 响应模型。"""

import uuid

from pydantic import BaseModel

from rebiu.db.models.enums import DocumentStatus
from rebiu.schemas.document import DocumentOut


class FolderEntry(BaseModel):
    name: str
    path: str
    document_count: int
    ready_count: int


class BrowseOut(BaseModel):
    path: str
    knowledge_base_id: uuid.UUID
    knowledge_base_name: str
    folders: list[FolderEntry]
    files: list[DocumentOut]
    files_total: int
    page: int = 1
    page_size: int = 1


class SearchItemOut(BaseModel):
    id: uuid.UUID
    filename: str
    relative_path: str
    status: DocumentStatus
    mime_type: str
    file_size_bytes: int

    model_config = {"from_attributes": True}


class SearchOut(BaseModel):
    items: list[SearchItemOut]
    total: int
    page: int
    page_size: int
