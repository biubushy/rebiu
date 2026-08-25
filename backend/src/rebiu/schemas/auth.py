# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Auth schemas。"""

from pydantic import BaseModel, Field, model_validator


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class AdminProfileResponse(BaseModel):
    username: str


class UpdateAccountRequest(BaseModel):
    current_password: str
    new_username: str | None = Field(default=None, min_length=1, max_length=64)
    new_password: str | None = Field(default=None, min_length=6, max_length=128)

    @model_validator(mode="after")
    def require_change(self) -> "UpdateAccountRequest":
        if not self.new_username and not self.new_password:
            raise ValueError("new_username or new_password is required")
        return self


class UpdateAccountResponse(BaseModel):
    username: str
    access_token: str
    token_type: str = "bearer"
    expires_in: int
