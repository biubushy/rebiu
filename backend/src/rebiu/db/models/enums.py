# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""领域枚举。"""

import enum


class KnowledgeBaseStatus(str, enum.Enum):
    READY = "ready"
    REBUILDING = "rebuilding"
    EMPTY = "empty"
    DISABLED = "disabled"


class DocumentStatus(str, enum.Enum):
    PENDING = "pending"
    PARSING = "parsing"
    CHUNKING = "chunking"
    EMBEDDING = "embedding"
    READY = "ready"
    FAILED = "failed"


class IndexTaskType(str, enum.Enum):
    DOCUMENT_INDEX = "document_index"
    KB_REBUILD = "kb_rebuild"


class IndexTaskStatus(str, enum.Enum):
    QUEUED = "queued"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
