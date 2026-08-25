# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Admin 认证路由。"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.api.deps import get_app_settings, get_current_admin, get_db
from rebiu.config import Settings
from rebiu.core.security import create_access_token, hash_password, verify_password
from rebiu.db.models import AdminUser
from rebiu.schemas.auth import (
    AdminProfileResponse,
    LoginRequest,
    LoginResponse,
    UpdateAccountRequest,
    UpdateAccountResponse,
)
from rebiu.services.demo_mode import ensure_demo_mode_writable
from rebiu.services.providers_factory import load_system_config

router = APIRouter(prefix="/admin/auth", tags=["admin-v1"])


@router.post("/login", response_model=LoginResponse)
async def login(
    body: LoginRequest,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
) -> LoginResponse:
    admin = await db.scalar(select(AdminUser).where(AdminUser.username == body.username))
    if admin is None or not verify_password(body.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_access_token(
        admin.username,
        secret=settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
        expires_minutes=settings.jwt_expire_minutes,
    )
    return LoginResponse(
        access_token=token,
        expires_in=settings.jwt_expire_minutes * 60,
    )


@router.get("/me", response_model=AdminProfileResponse)
async def get_profile(
    admin: AdminUser = Depends(get_current_admin),
) -> AdminProfileResponse:
    return AdminProfileResponse(username=admin.username)


@router.patch("/account", response_model=UpdateAccountResponse)
async def update_account(
    body: UpdateAccountRequest,
    admin: AdminUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
) -> UpdateAccountResponse:
    config = await load_system_config(db)
    ensure_demo_mode_writable(config)
    if not verify_password(body.current_password, admin.password_hash):
        raise HTTPException(status_code=401, detail="Invalid current password")

    if body.new_username and body.new_username != admin.username:
        taken = await db.scalar(
            select(AdminUser).where(
                AdminUser.username == body.new_username,
                AdminUser.id != admin.id,
            )
        )
        if taken is not None:
            raise HTTPException(status_code=409, detail="Username already taken")
        admin.username = body.new_username

    if body.new_password:
        admin.password_hash = hash_password(body.new_password)

    await db.commit()
    await db.refresh(admin)

    token = create_access_token(
        admin.username,
        secret=settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
        expires_minutes=settings.jwt_expire_minutes,
    )
    return UpdateAccountResponse(
        username=admin.username,
        access_token=token,
        expires_in=settings.jwt_expire_minutes * 60,
    )
