"""v1 开放 API。"""

from fastapi import APIRouter

from rebiu.api.v1.documents import router as documents_router
from rebiu.api.v1.retrieve import router as retrieve_router

router = APIRouter()
router.include_router(retrieve_router)
router.include_router(documents_router)

__all__ = ["router"]
