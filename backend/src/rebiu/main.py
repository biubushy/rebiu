# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
FastAPI 应用：lifespan 管理 Redis/Qdrant/DB，挂载系统路由。
"""

from contextlib import asynccontextmanager
import os
from pathlib import Path

import httpx
from arq import create_pool
from arq.connections import RedisSettings
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from qdrant_client import AsyncQdrantClient

from rebiu import __version__
from rebiu.api.admin import router as admin_router
from rebiu.api.middleware import TraceIdMiddleware
from rebiu.api.routes import system
from rebiu.api.v1 import router as v1_router
from rebiu.config import Settings, get_settings
from rebiu.core.exceptions import AppError, app_error_handler, http_exception_handler
from rebiu.core.logging import setup_logging
from rebiu.db.init_db import init_db
from rebiu.db.session import dispose_engine, get_session_factory, init_engine

OPENAPI_TAGS = [
    {
        "name": "system",
        "description": "健康检查与就绪探针，供负载均衡与编排使用。",
    },
    {
        "name": "admin-v1",
        "description": "管理 API v1：认证、知识库、文档索引、系统配置、API Key 与运维状态。",
    },
    {
        "name": "retrieval-v1",
        "description": "开放检索 API v1：基于 API Key 的 chunk 级语义召回与文档 content 取回。",
    },
]


def _resolve_frontend_dist() -> Path | None:
    """解析前端 dist：优先 FRONTEND_DIST → 容器默认路径 → 开发仓库路径。"""
    candidates = [
        Path(os.environ["FRONTEND_DIST"]) if os.environ.get("FRONTEND_DIST") else None,
        Path("/app/frontend/dist"),
        Path(__file__).resolve().parents[3] / "frontend" / "dist",
    ]
    for candidate in candidates:
        if candidate is not None and candidate.is_dir():
            return candidate
    return None


def _mount_frontend(application: FastAPI, frontend_dist: Path) -> None:
    """挂载 Vite 构建产物：/assets 静态资源 + SPA history fallback。"""
    assets_dir = frontend_dist / "assets"
    if assets_dir.is_dir():
        application.mount(
            "/assets",
            StaticFiles(directory=str(assets_dir)),
            name="frontend-assets",
        )

    index_html = frontend_dist / "index.html"

    @application.get("/", include_in_schema=False)
    async def spa_index() -> FileResponse:
        return FileResponse(index_html)

    @application.get("/{full_path:path}", include_in_schema=False)
    async def spa_fallback(full_path: str) -> FileResponse:
        candidate = frontend_dist / full_path
        if candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(index_html)


def create_app(settings: Settings | None = None) -> FastAPI:
    """应用工厂；测试可注入 Settings 与 mock 外部连接。"""

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        cfg = settings or get_settings()
        setup_logging(cfg.log_level)
        init_engine(cfg.database_url)
        session_factory = get_session_factory()
        await init_db(session_factory, cfg)

        app.state.settings = cfg
        app.state.redis = await create_pool(RedisSettings.from_dsn(cfg.redis_url))
        app.state.qdrant = AsyncQdrantClient(url=cfg.qdrant_url)
        app.state.http = httpx.AsyncClient(timeout=httpx.Timeout(120.0))

        yield

        await app.state.http.aclose()

        await app.state.redis.close()
        await app.state.qdrant.close()
        await dispose_engine()

    application = FastAPI(
        title="rebiu",
        description=(
            "知识召回服务平台：管理员通过 admin-v1 构建索引，外部应用通过 retrieval-v1 执行 chunk 级语义检索与文档 content 二次取回。"
        ),
        version=__version__,
        lifespan=lifespan,
        openapi_tags=OPENAPI_TAGS,
    )
    application.add_middleware(TraceIdMiddleware)
    application.include_router(system.router)
    application.include_router(admin_router)
    application.include_router(v1_router)
    application.add_exception_handler(AppError, app_error_handler)
    application.add_exception_handler(HTTPException, http_exception_handler)

    frontend_dist = _resolve_frontend_dist()
    if frontend_dist is not None:
        _mount_frontend(application, frontend_dist)

    return application


app = create_app()
