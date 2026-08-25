# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
Provider 与配置解析工厂。
"""

import httpx
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.config import Settings
from rebiu.db.models import SystemConfig
from rebiu.providers.base import EmbeddingProvider
from rebiu.providers.embedding.registry import build_embedder
from rebiu.providers.parser.mineru import MinerUParser
from rebiu.providers.storage.local_fs import LocalFsStorage
from rebiu.providers.vector.qdrant import QdrantVectorStore
from rebiu.services.storage_layout import resolve_storage_layout
from rebiu.services.config_values import (
    config_bool,
    config_int,
    config_secret,
    config_str,
)
from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.schemas.embedding_config import parse_embedding_config
from rebiu.services.env_fallback import resolve_mineru_config


async def load_system_config(session: AsyncSession) -> SystemConfig:
    config = await session.get(SystemConfig, 1)
    if config is None:
        raise RuntimeError("SystemConfig not seeded")
    return config


def build_storage(settings: Settings, system_config: SystemConfig) -> LocalFsStorage:
    layout = resolve_storage_layout(system_config, settings)
    layout.ensure_dirs()
    return LocalFsStorage(layout)


def build_mineru_parser(
    system_config: SystemConfig,
    http_client: httpx.AsyncClient,
) -> MinerUParser:
    cfg = resolve_mineru_config(system_config.mineru_config)
    return MinerUParser(
        base_url=config_str(cfg, "base_url"),
        api_key=config_secret(cfg),
        http_client=http_client,
        poll_interval_s=float(config_int(cfg, "poll_interval_s", 5)),
        timeout_s=float(config_int(cfg, "timeout_s", 600)),
        language=config_str(cfg, "language", default="ch"),
        enable_formula=config_bool(cfg, "enable_formula", True),
        enable_table=config_bool(cfg, "enable_table", True),
        is_ocr=config_bool(cfg, "is_ocr", True),
        page_ranges=cfg.get("page_ranges"),
    )


def build_embedding_provider(
    system_config: SystemConfig,
    http_client: httpx.AsyncClient,
) -> EmbeddingProvider:
    stored = dict(system_config.embedding_config or {})
    if not stored.get("vendor"):
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "embedding_config.vendor is required; update system embedding settings",
            status_code=503,
        )
    config = parse_embedding_config(stored)
    return build_embedder(config, http_client)


def build_vector_store(qdrant_client) -> QdrantVectorStore:
    return QdrantVectorStore(qdrant_client)


def resolve_chunk_config(system_config: SystemConfig, kb_overrides: dict | None) -> tuple[int, int]:
    overrides = kb_overrides or {}
    chunk_size = int(overrides.get("chunk_size", system_config.default_chunk_size))
    chunk_overlap = int(overrides.get("chunk_overlap", system_config.default_chunk_overlap))
    return chunk_size, chunk_overlap
