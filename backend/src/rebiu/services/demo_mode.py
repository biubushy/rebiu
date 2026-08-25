# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
"""演示模式：状态判定、密码校验与写操作拦截。"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime

from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.core.security import hash_password, verify_password
from rebiu.db.models import SystemConfig
from rebiu.db.models.enums import KnowledgeBaseStatus
from rebiu.schemas.document import UploadResponse
from rebiu.schemas.knowledge_base import KnowledgeBaseCreate, KnowledgeBaseOut, KnowledgeBaseUpdate

_DEMO_BLOCK_MESSAGE = "演示模式下不可执行此操作"


def is_demo_mode_enabled(config: SystemConfig) -> bool:
    return bool(config.demo_mode_enabled)


def demo_mode_blocked() -> None:
    raise AppError(
        ErrorCode.DEMO_MODE_BLOCKED,
        _DEMO_BLOCK_MESSAGE,
        status_code=403,
    )


def ensure_demo_mode_writable(config: SystemConfig) -> None:
    if is_demo_mode_enabled(config):
        demo_mode_blocked()


def verify_demo_password(config: SystemConfig, plain: str) -> bool:
    if not config.demo_mode_password_hash:
        return False
    return verify_password(plain, config.demo_mode_password_hash)


def set_demo_password_hash(config: SystemConfig, plain: str) -> None:
    config.demo_mode_password_hash = hash_password(plain)


def seed_demo_password_if_missing(config: SystemConfig, plain: str) -> None:
    if not config.demo_mode_password_hash and plain.strip():
        set_demo_password_hash(config, plain.strip())


def demo_upload_response() -> UploadResponse:
    return UploadResponse(accepted=1, skipped=0, skipped_reasons=[], documents=[])


def demo_knowledge_base_create_response(payload: KnowledgeBaseCreate) -> KnowledgeBaseOut:
    now = datetime.now(UTC)
    return KnowledgeBaseOut(
        id=uuid.uuid4(),
        name=payload.name,
        description=payload.description,
        status=KnowledgeBaseStatus.EMPTY,
        config_overrides=payload.config_overrides,
        qdrant_collection=f"kb_demo_{uuid.uuid4().hex[:8]}",
        document_count=0,
        ready_document_count=0,
        created_at=now,
        updated_at=now,
    )


def is_kb_patch_metadata_only(payload: KnowledgeBaseUpdate) -> bool:
    return payload.status is None and payload.config_overrides is None


def guard_kb_patch_in_demo(payload: KnowledgeBaseUpdate) -> None:
    if payload.status is not None or payload.config_overrides is not None:
        demo_mode_blocked()
