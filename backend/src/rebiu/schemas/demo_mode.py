# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
"""演示模式 schemas。"""

from pydantic import BaseModel, Field


class DemoModeStatus(BaseModel):
    enabled: bool


class DemoModeToggleRequest(BaseModel):
    enabled: bool
    password: str = Field(min_length=1, max_length=128)


class DemoModePasswordUpdateRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=6, max_length=128)
