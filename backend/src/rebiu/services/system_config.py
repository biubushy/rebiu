# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""SystemConfig 读取与更新；变更触发 KB 重建。"""

from typing import Any

from arq.connections import ArqRedis
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.config import get_settings
from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.db.models import KnowledgeBase, SystemConfig
from rebiu.db.models.enums import KnowledgeBaseStatus
from rebiu.schemas.system_config import SystemConfigOut, SystemConfigUpdate
from rebiu.services.config_resolver import (
    merge_secret_updates,
    redact_secrets,
    system_update_requires_rebuild,
)
from rebiu.schemas.embedding_config import (
    dump_embedding_config,
    parse_embedding_config,
    reject_legacy_embedding_keys,
)
from rebiu.schemas.rerank_config import dump_rerank_config, parse_rerank_config, reject_legacy_rerank_keys
from rebiu.services.indexing import enqueue_kb_rebuild
from rebiu.services.mcp_gateway import set_mcp_enabled_redis
from rebiu.services.providers_factory import load_system_config
from rebiu.services.public_url import normalize_public_base_url


def _validate_config_updates(updates: dict[str, Any]) -> None:
    """校验枚举类配置项。"""
    embedding = updates.get("embedding_config")
    if embedding:
        reject_legacy_embedding_keys(embedding)
    rerank = updates.get("rerank_config")
    if rerank:
        reject_legacy_rerank_keys(rerank)
    mode = updates.get("embedding_queue_mode")
    if mode is not None and str(mode).lower() not in ("parallel", "serial"):
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "embedding_queue_mode must be parallel or serial",
            status_code=422,
        )


def _strip_mineru_model_fields(config: dict) -> dict:
    """MinerU model_version 由文件类型自动选择，禁止通过配置写入。"""
    cleaned = dict(config)
    cleaned.pop("model_version", None)
    cleaned.pop("backend", None)
    return cleaned


def _assert_mineru_api_key(config: dict) -> None:
    key = str(config.get("api_key") or "").strip()
    if not key or key == "***":
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "mineru_config.api_key is required",
            status_code=422,
        )


def _to_public(config: SystemConfig, *, rebuild_notice: str | None = None) -> SystemConfigOut:
    return SystemConfigOut(
        id=config.id,
        embedding_config=redact_secrets(config.embedding_config),
        rerank_config=redact_secrets(config.rerank_config),
        mineru_config=redact_secrets(config.mineru_config),
        default_chunk_size=config.default_chunk_size,
        default_chunk_overlap=config.default_chunk_overlap,
        default_chunk_top_n=config.default_chunk_top_n,
        default_rerank_top_n=config.default_rerank_top_n,
        default_doc_top_k=config.default_doc_top_k,
        default_max_return_bytes=config.default_max_return_bytes,
        default_rate_limit_per_minute=config.default_rate_limit_per_minute,
        embedding_queue_mode=config.embedding_queue_mode,
        embedding_queue_concurrency=config.embedding_queue_concurrency,
        preview_parsed_max_chars=config.preview_parsed_max_chars,
        preview_size_warn_bytes=config.preview_size_warn_bytes,
        preview_size_max_bytes=config.preview_size_max_bytes,
        admin_semantic_timeout_s=config.admin_semantic_timeout_s,
        admin_semantic_chunk_limit=config.admin_semantic_chunk_limit,
        admin_semantic_doc_limit=config.admin_semantic_doc_limit,
        preview_config=getattr(config, "preview_config", None) or {},
        storage_root=config.storage_root,
        supported_mime_types=config.supported_mime_types,
        mcp_enabled=config.mcp_enabled,
        mcp_public_base_url=config.mcp_public_base_url,
        api_public_base_url=config.api_public_base_url,
        updated_at=config.updated_at,
        rebuild_notice=rebuild_notice,
    )


async def get_system_config_public(session: AsyncSession) -> SystemConfigOut:
    config = await load_system_config(session)
    return _to_public(config)


async def update_system_config(
    session: AsyncSession,
    payload: SystemConfigUpdate,
    redis: ArqRedis,
) -> SystemConfigOut:
    config = await load_system_config(session)
    updates: dict[str, Any] = payload.model_dump(exclude_unset=True)
    _validate_config_updates(updates)

    rebuild_notice: str | None = None

    if "embedding_config" in updates and updates["embedding_config"] is not None:
        incoming_embedding = updates["embedding_config"]
        current_embedding = config.embedding_config or {}
        if incoming_embedding.get("vendor") != current_embedding.get("vendor"):
            merged_embedding = dict(incoming_embedding)
            if merged_embedding.get("api_key") == "***":
                merged_embedding["api_key"] = current_embedding.get("api_key") or ""
            elif "api_key" not in merged_embedding:
                merged_embedding["api_key"] = current_embedding.get("api_key") or ""
        else:
            merged_embedding = merge_secret_updates(current_embedding, incoming_embedding)
        old_dim = (config.embedding_config or {}).get("dimension")
        parsed_embedding = parse_embedding_config(merged_embedding)
        if old_dim is not None and int(old_dim) != parsed_embedding.dimension:
            rebuild_notice = (
                f"embedding_config.dimension changed from {old_dim} to {parsed_embedding.dimension}; "
                "rebuild all knowledge bases before retrieval uses the new vectors"
            )
        updates["embedding_config"] = dump_embedding_config(parsed_embedding)
    if "rerank_config" in updates and updates["rerank_config"] is not None:
        incoming_rerank = updates["rerank_config"]
        current_rerank = config.rerank_config or {}
        if incoming_rerank.get("vendor") != current_rerank.get("vendor"):
            merged_rerank = dict(incoming_rerank)
            if merged_rerank.get("api_key") == "***":
                merged_rerank["api_key"] = current_rerank.get("api_key") or ""
            elif "api_key" not in merged_rerank:
                merged_rerank["api_key"] = current_rerank.get("api_key") or ""
        else:
            merged_rerank = merge_secret_updates(current_rerank, incoming_rerank)
        updates["rerank_config"] = dump_rerank_config(parse_rerank_config(merged_rerank))
    if "mineru_config" in updates and updates["mineru_config"] is not None:
        merged_mineru = _strip_mineru_model_fields(
            merge_secret_updates(config.mineru_config, updates["mineru_config"])
        )
        _assert_mineru_api_key(merged_mineru)
        updates["mineru_config"] = merged_mineru

    needs_rebuild = system_update_requires_rebuild(config, updates)

    for field, value in updates.items():
        if field == "api_public_base_url":
            value = normalize_public_base_url(value if isinstance(value, str) else None)
        setattr(config, field, value)

    if "storage_root" in updates:
        from rebiu.services.storage_layout import resolve_storage_layout

        layout = resolve_storage_layout(config, get_settings())
        layout.ensure_dirs()

    if needs_rebuild:
        kbs = list(
            (
                await session.scalars(
                    select(KnowledgeBase).where(
                        KnowledgeBase.status.in_(
                            [KnowledgeBaseStatus.READY, KnowledgeBaseStatus.EMPTY]
                        )
                    )
                )
            ).all()
        )
        for kb in kbs:
            if kb.status == KnowledgeBaseStatus.READY and kb.ready_document_count > 0:
                kb.status = KnowledgeBaseStatus.REBUILDING
        await session.commit()
        for kb in kbs:
            if (
                kb.ready_document_count > 0
                and kb.status != KnowledgeBaseStatus.DISABLED
            ):
                await enqueue_kb_rebuild(redis, kb.id, session=session)
    else:
        await session.commit()

    if "mcp_enabled" in updates and updates["mcp_enabled"] is not None:
        await set_mcp_enabled_redis(redis, bool(updates["mcp_enabled"]))

    await session.refresh(config)
    return _to_public(config, rebuild_notice=rebuild_notice)
