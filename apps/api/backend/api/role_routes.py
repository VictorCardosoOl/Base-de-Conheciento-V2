import uuid
from typing import Any

from fastapi import APIRouter, Depends, Query, status

from backend.dependencies.dependencies import (
    get_active_user,
    get_db,
    require_role,
)
from backend.models.user import Role, User
from backend.schemas.role_schemas import (
    CompanyRoleListResponse,
    CompanyRoleOut,
    CreateCompanyRoleRequest,
    UpdateCompanyRoleRequest,
)
from backend.schemas.user_schemas import ErrorResponse
from backend.services.company_role_service import CompanyRoleService
from sqlalchemy.orm import Session

router = APIRouter(prefix="/admin/roles", tags=["Papéis e Permissões (RBAC)"])

_ERRORS: dict[int | str, dict[str, Any]] = {
    401: {"model": ErrorResponse, "description": "Não autenticado"},
    403: {"model": ErrorResponse, "description": "Requer permissão administrativa"},
    404: {"model": ErrorResponse, "description": "Perfil não encontrado"},
    409: {"model": ErrorResponse, "description": "Conflito de nome ou dependência de usuários"},
}


def get_company_role_service(db: Session = Depends(get_db)) -> CompanyRoleService:
    return CompanyRoleService(db)


def _resolve_company_id(user: User, company_id: uuid.UUID | None) -> uuid.UUID:
    if user.company_id:
        return user.company_id
    if user.role == Role.ADMIN.value and company_id:
        return company_id
    from backend.core.errors import BadRequestError
    raise BadRequestError("Empresa não especificada")


@router.get(
    "",
    response_model=CompanyRoleListResponse,
    summary="Listar perfis/cargos da empresa",
    responses=_ERRORS,
)
def list_roles(
    company_id: uuid.UUID | None = Query(default=None),
    user: User = Depends(require_role(Role.ADMIN, Role.EDITOR)),
    service: CompanyRoleService = Depends(get_company_role_service),
) -> CompanyRoleListResponse:
    resolved_id = _resolve_company_id(user, company_id)
    roles = service.list_roles_for_company(resolved_id)
    out = []
    for r in roles:
        users_count = service.count_users_in_role(r.id)
        out.append(
            CompanyRoleOut(
                id=r.id,
                company_id=r.company_id,
                name=r.name,
                description=r.description,
                is_default=r.is_default,
                permissions=[p.permission_code for p in r.permissions],
                users_count=users_count,
            )
        )
    return CompanyRoleListResponse(roles=out, total=len(out))


@router.post(
    "",
    response_model=CompanyRoleOut,
    status_code=status.HTTP_201_CREATED,
    summary="Criar novo perfil/cargo na empresa",
    responses=_ERRORS,
)
def create_role(
    payload: CreateCompanyRoleRequest,
    company_id: uuid.UUID | None = Query(default=None),
    user: User = Depends(require_role(Role.ADMIN, Role.EDITOR)),
    service: CompanyRoleService = Depends(get_company_role_service),
) -> CompanyRoleOut:
    resolved_id = _resolve_company_id(user, company_id)
    role = service.create_role(
        company_id=resolved_id,
        name=payload.name,
        description=payload.description,
        is_default=payload.is_default,
        permissions=payload.permissions,
    )
    return CompanyRoleOut(
        id=role.id,
        company_id=role.company_id,
        name=role.name,
        description=role.description,
        is_default=role.is_default,
        permissions=[p.permission_code for p in role.permissions],
        users_count=0,
    )


@router.put(
    "/{role_id}",
    response_model=CompanyRoleOut,
    summary="Atualizar perfil/cargo",
    responses=_ERRORS,
)
def update_role(
    role_id: uuid.UUID,
    payload: UpdateCompanyRoleRequest,
    company_id: uuid.UUID | None = Query(default=None),
    user: User = Depends(require_role(Role.ADMIN, Role.EDITOR)),
    service: CompanyRoleService = Depends(get_company_role_service),
) -> CompanyRoleOut:
    resolved_id = _resolve_company_id(user, company_id)
    role = service.update_role(
        role_id=role_id,
        company_id=resolved_id,
        name=payload.name,
        description=payload.description,
        is_default=payload.is_default,
        permissions=payload.permissions,
    )
    users_count = service.count_users_in_role(role.id)
    return CompanyRoleOut(
        id=role.id,
        company_id=role.company_id,
        name=role.name,
        description=role.description,
        is_default=role.is_default,
        permissions=[p.permission_code for p in role.permissions],
        users_count=users_count,
    )


@router.delete(
    "/{role_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Excluir perfil/cargo",
    responses=_ERRORS,
)
def delete_role(
    role_id: uuid.UUID,
    company_id: uuid.UUID | None = Query(default=None),
    user: User = Depends(require_role(Role.ADMIN, Role.EDITOR)),
    service: CompanyRoleService = Depends(get_company_role_service),
) -> None:
    resolved_id = _resolve_company_id(user, company_id)
    service.delete_role(role_id, resolved_id)


@router.get(
    "/my-permissions",
    summary="Obter permissões atômicas do usuário logado",
)
def get_my_permissions(
    user: User = Depends(get_active_user),
    service: CompanyRoleService = Depends(get_company_role_service),
) -> dict[str, Any]:
    perms = service.get_user_permissions(user)
    return {
        "user_id": str(user.id),
        "role": user.role,
        "company_id": str(user.company_id) if user.company_id else None,
        "permissions": sorted(list(perms)),
    }

