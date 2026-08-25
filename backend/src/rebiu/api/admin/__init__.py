# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Admin API 路由聚合。"""

from fastapi import APIRouter

from rebiu.api.admin import api_keys as admin_api_keys
from rebiu.api.admin import auth, demo_mode, documents, knowledge_bases, mcp_gateway, status, system_config, tasks

router = APIRouter()
router.include_router(auth.router)
router.include_router(demo_mode.router)
router.include_router(knowledge_bases.router)
router.include_router(documents.router)
router.include_router(admin_api_keys.router)
router.include_router(system_config.router)
router.include_router(mcp_gateway.router)
router.include_router(status.router)
router.include_router(tasks.router)
