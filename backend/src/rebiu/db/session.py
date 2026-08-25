# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
异步 SQLAlchemy 引擎与会话工厂。
"""

from collections.abc import AsyncGenerator

from sqlalchemy import event
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

_engine: AsyncEngine | None = None
_session_factory: async_sessionmaker[AsyncSession] | None = None


def _set_sqlite_wal(dbapi_connection, _connection_record) -> None:
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.close()


def init_engine(database_url: str, *, echo: bool = False, **engine_kwargs) -> AsyncEngine:
    """创建全局 async engine 与 sessionmaker。"""
    global _engine, _session_factory
    _engine = create_async_engine(database_url, echo=echo, **engine_kwargs)
    if database_url.startswith("sqlite"):
        event.listen(_engine.sync_engine, "connect", _set_sqlite_wal)
    _session_factory = async_sessionmaker(_engine, expire_on_commit=False)
    return _engine


def get_engine() -> AsyncEngine:
    if _engine is None:
        raise RuntimeError("Database engine not initialized")
    return _engine


def get_session_factory() -> async_sessionmaker[AsyncSession]:
    if _session_factory is None:
        raise RuntimeError("Session factory not initialized")
    return _session_factory


async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI Depends 用：yield 一个 AsyncSession。"""
    factory = get_session_factory()
    async with factory() as session:
        yield session


async def dispose_engine() -> None:
    global _engine, _session_factory
    if _engine is not None:
        await _engine.dispose()
    _engine = None
    _session_factory = None
