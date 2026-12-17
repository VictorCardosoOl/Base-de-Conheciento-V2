import uuid
from typing import Sequence

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from backend.core.errors import ConflictError, NotFoundError
from backend.models.permission import CompanyRole, RolePermission
from backend.models.user import User


class CompanyRoleService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_roles_for_company(self, company_id: uuid.UUID) -> list[CompanyRole]:
        stmt = (
            select(CompanyRole)
            .where(CompanyRole.company_id == company_id)
            .order_by(CompanyRole.name.asc())
        )
        return list(self.db.scalars(stmt).all())

    def get_role_or_raise(self, role_id: uuid.UUID, company_id: uuid.UUID) -> CompanyRole:
        stmt = select(CompanyRole).where(
            CompanyRole.id == role_id, CompanyRole.company_id == company_id
        )
        role = self.db.scalars(stmt).first()
        if not role:
            raise NotFoundError("Perfil/Cargo não encontrado")
        return role

    def count_users_in_role(self, role_id: uuid.UUID) -> int:
        stmt = select(func.count(User.id)).where(User.custom_role_id == role_id)
        return self.db.scalar(stmt) or 0

    def create_role(
        self,
        company_id: uuid.UUID,
        name: str,
        description: str | None,
        is_default: bool,
        permissions: Sequence[str],
    ) -> CompanyRole:
        # Verifica se já existe perfil com o mesmo nome na empresa
        existing = self.db.scalars(
            select(CompanyRole).where(
                CompanyRole.company_id == company_id,
                func.lower(CompanyRole.name) == name.strip().lower(),
            )
        ).first()
        if existing:
            raise ConflictError(f"Já existe um perfil com o nome '{name}' nesta empresa")

        if is_default:
            # Desativa outros perfis default da mesma empresa
            self.db.query(CompanyRole).filter(
                CompanyRole.company_id == company_id, CompanyRole.is_default.is_(True)
            ).update({"is_default": False})

        role = CompanyRole(
            company_id=company_id,
            name=name.strip(),
            description=description.strip() if description else None,
            is_default=is_default,
        )
        self.db.add(role)
        self.db.flush()

        # Adiciona permissões atômicas
        for perm in set(permissions):
            p_code = perm.strip()
            if p_code:
                self.db.add(RolePermission(role_id=role.id, permission_code=p_code))

        self.db.commit()
        self.db.refresh(role)
        return role

    def update_role(
        self,
        role_id: uuid.UUID,
        company_id: uuid.UUID,
        name: str | None = None,
        description: str | None = None,
        is_default: bool | None = None,
        permissions: Sequence[str] | None = None,
    ) -> CompanyRole:
        role = self.get_role_or_raise(role_id, company_id)

        if name is not None:
            name_clean = name.strip()
            if name_clean.lower() != role.name.lower():
                existing = self.db.scalars(
                    select(CompanyRole).where(
                        CompanyRole.company_id == company_id,
                        func.lower(CompanyRole.name) == name_clean.lower(),
                        CompanyRole.id != role.id,
                    )
                ).first()
                if existing:
                    raise ConflictError(f"Já existe outro perfil com o nome '{name}' nesta empresa")
            role.name = name_clean

        if description is not None:
            role.description = description.strip() if description else None

        if is_default is not None:
            if is_default:
                self.db.query(CompanyRole).filter(
                    CompanyRole.company_id == company_id,
                    CompanyRole.id != role.id,
                    CompanyRole.is_default.is_(True),
                ).update({"is_default": False})
            role.is_default = is_default

        if permissions is not None:
            # Limpa permissões antigas e insere novas
            self.db.execute(delete(RolePermission).where(RolePermission.role_id == role.id))
            for perm in set(permissions):
                p_code = perm.strip()
                if p_code:
                    self.db.add(RolePermission(role_id=role.id, permission_code=p_code))

        self.db.commit()
        self.db.refresh(role)
        return role

    def delete_role(self, role_id: uuid.UUID, company_id: uuid.UUID) -> None:
        role = self.get_role_or_raise(role_id, company_id)
        users_count = self.count_users_in_role(role_id)
        if users_count > 0:
            raise ConflictError(
                f"Não é possível excluir este perfil porque existem {users_count} usuário(s) associados a ele."
            )

        self.db.delete(role)
        self.db.commit()

    def get_user_permissions(self, user: User) -> set[str]:
        """Calcula o conjunto de permissões efetivas do usuário."""
        # Super Admin global tem todas as permissões
        if user.role == "admin" and not user.company_id:
            from backend.core.permissions_catalog import SystemPermission
            return {p.value for p in SystemPermission}

        # Supervisor da empresa (Role.ADMIN ou EDITOR na empresa)
        if user.role in ("admin", "editor"):
            from backend.core.permissions_catalog import SUPERVISOR_DEFAULT_PERMISSIONS
            return set(SUPERVISOR_DEFAULT_PERMISSIONS)

        # Usuário associado a um perfil parametrizável
        if user.custom_role_id:
            perms = self.db.scalars(
                select(RolePermission.permission_code).where(
                    RolePermission.role_id == user.custom_role_id
                )
            ).all()
            return set(perms)

        # Usuário sem custom_role (fallback para perfil leitor)
        from backend.core.permissions_catalog import COLABORADOR_DEFAULT_PERMISSIONS
        return set(COLABORADOR_DEFAULT_PERMISSIONS)

