# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""AdminUser ORM。"""

import uuid

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from rebiu.db.models.base import Base, GUID, TimestampMixin


class AdminUser(Base, TimestampMixin):
    __tablename__ = "admin_users"

    id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    username: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
