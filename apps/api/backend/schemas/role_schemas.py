import uuid
from pydantic import BaseModel, Field


class RolePermissionSchema(BaseModel):
    permission_code: str


class CreateCompanyRoleRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100, description="Nome do cargo/perfil")
    description: str | None = Field(None, max_length=500, description="Descrição do perfil")
    is_default: bool = Field(False, description="Se novos usuários da empresa receberão este perfil")
    permissions: list[str] = Field(default_factory=list, description="Lista de códigos de permissão")


class UpdateCompanyRoleRequest(BaseModel):
    name: str | None = Field(None, min_length=2, max_length=100)
    description: str | None = Field(None, max_length=500)
    is_default: bool | None = None
    permissions: list[str] | None = None


class CompanyRoleOut(BaseModel):
    id: uuid.UUID
    company_id: uuid.UUID
    name: str
    description: str | None
    is_default: bool
    permissions: list[str]
    users_count: int = 0


class CompanyRoleListResponse(BaseModel):
    roles: list[CompanyRoleOut]
    total: int

