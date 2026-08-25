# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""数据库初始化：建表、seed 管理员与 SystemConfig。"""

from pathlib import Path

from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from rebiu.config import Settings
from rebiu.core.security import hash_password
from rebiu.db.models import AdminUser, Base, SystemConfig
from rebiu.db.session import get_engine
from rebiu.services.demo_mode import seed_demo_password_if_missing
from rebiu.services.env_fallback import bootstrap_system_config_dict
from rebiu.services.upload_types import DEFAULT_SUPPORTED_MIME_TYPES


def _default_system_config(settings: Settings) -> dict:
    boot = bootstrap_system_config_dict(settings)
    boot["supported_mime_types"] = list(DEFAULT_SUPPORTED_MIME_TYPES)
    return boot


async def _migrate_system_config_columns() -> None:
    """SQLite 增量列：embedding 队列模式（幂等）。"""
    engine = get_engine()
    async with engine.begin() as conn:
        result = await conn.execute(text("PRAGMA table_info(system_config)"))
        columns = {row[1] for row in result.fetchall()}
        if "embedding_queue_mode" not in columns:
            await conn.execute(
                text(
                    "ALTER TABLE system_config ADD COLUMN embedding_queue_mode "
                    "VARCHAR(16) NOT NULL DEFAULT 'parallel'"
                )
            )
        if "embedding_queue_concurrency" not in columns:
            await conn.execute(
                text(
                    "ALTER TABLE system_config ADD COLUMN embedding_queue_concurrency "
                    "INTEGER NOT NULL DEFAULT 5"
                )
            )
        if "preview_parsed_max_chars" not in columns:
            await conn.execute(
                text(
                    "ALTER TABLE system_config ADD COLUMN preview_parsed_max_chars "
                    "INTEGER NOT NULL DEFAULT 51200"
                )
            )
        if "preview_config" not in columns:
            await conn.execute(
                text(
                    "ALTER TABLE system_config ADD COLUMN preview_config TEXT NOT NULL DEFAULT '{}'"
                )
            )
        if "preview_size_warn_bytes" not in columns:
            await conn.execute(
                text(
                    "ALTER TABLE system_config ADD COLUMN preview_size_warn_bytes "
                    "INTEGER NOT NULL DEFAULT 52428800"
                )
            )
        if "preview_size_max_bytes" not in columns:
            await conn.execute(
                text(
                    "ALTER TABLE system_config ADD COLUMN preview_size_max_bytes "
                    "INTEGER NOT NULL DEFAULT 104857600"
                )
            )
        if "admin_semantic_timeout_s" not in columns:
            await conn.execute(
                text(
                    "ALTER TABLE system_config ADD COLUMN admin_semantic_timeout_s "
                    "REAL NOT NULL DEFAULT 2.5"
                )
            )
        if "admin_semantic_chunk_limit" not in columns:
            await conn.execute(
                text(
                    "ALTER TABLE system_config ADD COLUMN admin_semantic_chunk_limit "
                    "INTEGER NOT NULL DEFAULT 80"
                )
            )
        if "admin_semantic_doc_limit" not in columns:
            await conn.execute(
                text(
                    "ALTER TABLE system_config ADD COLUMN admin_semantic_doc_limit "
                    "INTEGER NOT NULL DEFAULT 20"
                )
            )
        if "mcp_enabled" not in columns:
            await conn.execute(
                text(
                    "ALTER TABLE system_config ADD COLUMN mcp_enabled "
                    "INTEGER NOT NULL DEFAULT 0"
                )
            )
        if "mcp_public_base_url" not in columns:
            await conn.execute(
                text(
                    "ALTER TABLE system_config ADD COLUMN mcp_public_base_url "
                    "VARCHAR(512)"
                )
            )
        if "api_public_base_url" not in columns:
            await conn.execute(
                text(
                    "ALTER TABLE system_config ADD COLUMN api_public_base_url "
                    "VARCHAR(512)"
                )
            )
        if "demo_mode_enabled" not in columns:
            await conn.execute(
                text(
                    "ALTER TABLE system_config ADD COLUMN demo_mode_enabled "
                    "INTEGER NOT NULL DEFAULT 0"
                )
            )
        if "demo_mode_password_hash" not in columns:
            await conn.execute(
                text(
                    "ALTER TABLE system_config ADD COLUMN demo_mode_password_hash "
                    "VARCHAR(255)"
                )
            )


async def _migrate_api_keys_columns() -> None:
    """SQLite 增量列：API Key 撤销时间（幂等）。"""
    engine = get_engine()
    async with engine.begin() as conn:
        result = await conn.execute(text("PRAGMA table_info(api_keys)"))
        columns = {row[1] for row in result.fetchall()}
        if "revoked_at" not in columns:
            await conn.execute(text("ALTER TABLE api_keys ADD COLUMN revoked_at DATETIME"))


async def create_tables() -> None:
    engine = get_engine()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def seed_defaults(session: AsyncSession, settings: Settings) -> None:
    """幂等 seed：单管理员 + SystemConfig id=1。"""
    admin = await session.scalar(select(AdminUser).where(AdminUser.username == settings.admin_username))
    if admin is None:
        session.add(
            AdminUser(
                username=settings.admin_username,
                password_hash=hash_password(settings.admin_password),
            )
        )

    config = await session.get(SystemConfig, 1)
    defaults = _default_system_config(settings)
    if config is None:
        new_config = SystemConfig(
            id=1,
            embedding_config=defaults["embedding_config"],
            rerank_config=defaults["rerank_config"],
            mineru_config=defaults["mineru_config"],
            preview_config=defaults.get("preview_config") or {},
            storage_root=defaults["storage_root"],
            supported_mime_types=defaults["supported_mime_types"],
            embedding_queue_mode="parallel",
            embedding_queue_concurrency=5,
            preview_parsed_max_chars=51200,
        )
        seed_demo_password_if_missing(new_config, settings.demo_mode_password)
        session.add(new_config)
    else:
        seed_demo_password_if_missing(config, settings.demo_mode_password)
    await session.commit()


async def init_db(session_factory: async_sessionmaker[AsyncSession], settings: Settings) -> None:
    """建表并 seed；确保 data 目录存在。"""
    Path(settings.data_dir).mkdir(parents=True, exist_ok=True)
    settings.raw_root.mkdir(parents=True, exist_ok=True)
    settings.parsed_root.mkdir(parents=True, exist_ok=True)
    settings.preview_cache_root.mkdir(parents=True, exist_ok=True)
    await create_tables()
    await _migrate_system_config_columns()
    await _migrate_api_keys_columns()
    async with session_factory() as session:
        await seed_defaults(session, settings)
        config = await session.get(SystemConfig, 1)
        if config is not None:
            seed_demo_password_if_missing(config, settings.demo_mode_password)
            await session.commit()
            from rebiu.services.storage_layout import resolve_storage_layout

            resolve_storage_layout(config, settings).ensure_dirs()
