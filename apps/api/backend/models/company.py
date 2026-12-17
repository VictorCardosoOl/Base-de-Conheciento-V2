import uuid
from datetime import datetime
from enum import StrEnum

from sqlalchemy import Boolean, CheckConstraint, Integer, String, Uuid, text
from sqlalchemy.orm import Mapped, mapped_column

from backend.models.base import Base, TimestampMixin


class CompanyPlan(StrEnum):
    STARTER = "starter"
    PRO = "pro"
    ENTERPRISE = "enterprise"


class Company(TimestampMixin, Base):
    __tablename__ = "companies"
    __table_args__ = (
        CheckConstraint("length(btrim(name)) > 0", name="company_name_not_blank"),
        CheckConstraint("max_users > 0", name="company_max_users_positive"),
        CheckConstraint(
            "plan IN ('starter', 'pro', 'enterprise')",
            name="company_plan_valid",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid, primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()")
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    trade_name: Mapped[str | None] = mapped_column(String(150))
    # CNPJ com ou sem pontuação (normalizado preferencialmente como apenas números, max 18 com pontuação)
    cnpj: Mapped[str | None] = mapped_column(String(18), unique=True, index=True)
    plan: Mapped[str] = mapped_column(
        String(30), nullable=False, default=CompanyPlan.STARTER.value, server_default=CompanyPlan.STARTER.value
    )
    max_users: Mapped[int] = mapped_column(
        Integer, nullable=False, default=10, server_default=text("10")
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )
    contact_email: Mapped[str | None] = mapped_column(String(254))
    contact_phone: Mapped[str | None] = mapped_column(String(30))

