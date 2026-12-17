import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field

from backend.models.company import CompanyPlan


class CompanyBase(BaseModel):
    name: str = Field(min_length=1, max_length=150, description="Razão Social ou Nome da Empresa")
    trade_name: str | None = Field(default=None, max_length=150, description="Nome Fantasia")
    cnpj: str | None = Field(default=None, max_length=18, description="CNPJ (com ou sem formatação)")
    plan: CompanyPlan = Field(default=CompanyPlan.STARTER, description="Plano contratado")
    max_users: int = Field(default=10, ge=1, le=10000, description="Limite máximo de colaboradores")
    contact_email: EmailStr | None = Field(default=None, description="Email de contato financeiro/admin")
    contact_phone: str | None = Field(default=None, max_length=30, description="Telefone comercial")


class CreateCompanyRequest(CompanyBase):
    pass


class UpdateCompanyRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    trade_name: str | None = Field(default=None, max_length=150)
    cnpj: str | None = Field(default=None, max_length=18)
    plan: CompanyPlan | None = None
    max_users: int | None = Field(default=None, ge=1, le=10000)
    is_active: bool | None = None
    contact_email: EmailStr | None = None
    contact_phone: str | None = None


class CompanyOut(CompanyBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    is_active: bool
    created_at: datetime
    updated_at: datetime
    active_users_count: int = 0


class CompanyListResponse(BaseModel):
    items: list[CompanyOut]
    total: int
    limit: int
    offset: int

