import uuid
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from backend.models.company import Company
from backend.models.user import User


class CompanyRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def get_by_id(self, company_id: uuid.UUID) -> Company | None:
        return self._db.get(Company, company_id)

    def get_by_cnpj(self, cnpj: str) -> Company | None:
        clean_cnpj = cnpj.strip()
        return self._db.scalar(select(Company).where(Company.cnpj == clean_cnpj))

    def list_companies(
        self,
        limit: int = 50,
        offset: int = 0,
        query: str | None = None,
        only_active: bool = False,
    ) -> tuple[list[tuple[Company, int]], int]:
        """Retorna lista de tuplas (Company, active_users_count) e total de empresas."""
        # Subquery para contagem de usuários ativos por empresa
        user_counts = (
            select(
                User.company_id,
                func.count(User.id).label("users_count")
            )
            .where(User.is_active.is_(True))
            .group_by(User.company_id)
            .subquery()
        )

        base_stmt = select(
            Company,
            func.coalesce(user_counts.c.users_count, 0).label("active_users_count")
        ).outerjoin(user_counts, Company.id == user_counts.c.company_id)

        if only_active:
            base_stmt = base_stmt.where(Company.is_active.is_(True))

        if query:
            q_clean = f"%{query.strip().lower()}%"
            base_stmt = base_stmt.where(
                or_(
                    func.lower(Company.name).like(q_clean),
                    func.lower(Company.trade_name).like(q_clean),
                    Company.cnpj.like(q_clean),
                )
            )

        total = self._db.scalar(
            select(func.count()).select_from(base_stmt.subquery())
        ) or 0

        rows = self._db.execute(
            base_stmt.order_by(Company.created_at.desc()).limit(limit).offset(offset)
        ).all()

        return [(row[0], int(row[1])) for row in rows], total

    def create(self, company: Company) -> Company:
        self._db.add(company)
        self._db.flush()
        return company

    def count_active_users(self, company_id: uuid.UUID) -> int:
        return self._db.scalar(
            select(func.count(User.id)).where(
                User.company_id == company_id,
                User.is_active.is_(True)
            )
        ) or 0

