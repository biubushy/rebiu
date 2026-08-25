# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""系统路由：health / ready。"""

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from rebiu.config import get_settings

router = APIRouter(tags=["system"])


@router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/ready")
async def ready(request: Request) -> dict:
    settings: Settings = get_settings()
    checks: dict[str, str] = {}
    all_ok = True

    try:
        await request.app.state.redis.ping()
        checks["redis"] = "ok"
    except Exception as exc:  # noqa: BLE001
        checks["redis"] = f"error: {exc}"
        all_ok = False

    try:
        await request.app.state.qdrant.get_collections()
        checks["qdrant"] = "ok"
    except Exception as exc:  # noqa: BLE001
        checks["qdrant"] = f"error: {exc}"
        all_ok = False

    try:
        worker_ok = await request.app.state.redis.exists(settings.arq_health_check_key)
        checks["worker"] = "ok" if worker_ok else "missing health key"
        if not worker_ok:
            all_ok = False
    except Exception as exc:  # noqa: BLE001
        checks["worker"] = f"error: {exc}"
        all_ok = False

    if all_ok:
        return {"status": "ready", "checks": checks}
    return JSONResponse(
        status_code=503,
        content={"status": "not_ready", "checks": checks},
    )
