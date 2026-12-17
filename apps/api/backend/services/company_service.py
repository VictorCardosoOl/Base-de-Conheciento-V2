import uuid
from sqlalchemy.orm import Session

from backend.core.errors import ConflictError, NotFoundError, FieldValidationError
from backend.models.company import Company, CompanyPlan
from backend.repositories.company_repository import CompanyRepository
from backend.schemas.company_schemas import CreateCompanyRequest, UpdateCompanyRequest


class CompanyService:
    def __init__(self, db: Session) -> None:
        self._db = db
        self._companies = CompanyRepository(db)

    def list_companies(
        self,
        limit: int = 50,
        offset: int = 0,
        query: str | None = None,
        only_active: bool = False,
    ) -> tuple[list[dict], int]:
        items_with_counts, total = self._companies.list_companies(
            limit=limit, offset=offset, query=query, only_active=only_active
        )
        result = []
        for company, count in items_with_counts:
            data = {
                "id": company.id,
                "name": company.name,
                "trade_name": company.trade_name,
                "cnpj": company.cnpj,
                "plan": company.plan,
                "max_users": company.max_users,
                "is_active": company.is_active,
                "contact_email": company.contact_email,
                "contact_phone": company.contact_phone,
                "created_at": company.created_at,
                "updated_at": company.updated_at,
                "active_users_count": count,
            }
            result.append(data)
        return result, total

    def get_company(self, company_id: uuid.UUID) -> dict:
        company = self._companies.get_by_id(company_id)
        if not company:
            raise NotFoundError("Empresa não encontrada")
        count = self._companies.count_active_users(company_id)
        return {
            "id": company.id,
            "name": company.name,
            "trade_name": company.trade_name,
            "cnpj": company.cnpj,
            "plan": company.plan,
            "max_users": company.max_users,
            "is_active": company.is_active,
            "contact_email": company.contact_email,
            "contact_phone": company.contact_phone,
            "created_at": company.created_at,
            "updated_at": company.updated_at,
            "active_users_count": count,
        }

    def create_company(self, payload: CreateCompanyRequest) -> dict:
        if payload.cnpj:
            clean_cnpj = payload.cnpj.strip()
            existing = self._companies.get_by_cnpj(clean_cnpj)
            if existing:
                raise ConflictError("Já existe uma empresa cadastrada com este CNPJ", field="cnpj")

        company = Company(
            name=payload.name.strip(),
            trade_name=payload.trade_name.strip() if payload.trade_name else None,
            cnpj=payload.cnpj.strip() if payload.cnpj else None,
            plan=payload.plan.value if isinstance(payload.plan, CompanyPlan) else payload.plan,
            max_users=payload.max_users,
            contact_email=str(payload.contact_email) if payload.contact_email else None,
            contact_phone=payload.contact_phone.strip() if payload.contact_phone else None,
        )
        self._companies.create(company)
        self._db.commit()
        return self.get_company(company.id)

    def update_company(self, company_id: uuid.UUID, payload: UpdateCompanyRequest) -> dict:
        company = self._companies.get_by_id(company_id)
        if not company:
            raise NotFoundError("Empresa não encontrada")

        if payload.cnpj is not None:
            clean_cnpj = payload.cnpj.strip()
            existing = self._companies.get_by_cnpj(clean_cnpj)
            if existing and existing.id != company.id:
                raise ConflictError("Já existe outra empresa com este CNPJ", field="cnpj")
            company.cnpj = clean_cnpj or None

        if payload.name is not None:
            company.name = payload.name.strip()
        if payload.trade_name is not None:
            company.trade_name = payload.trade_name.strip() or None
        if payload.plan is not None:
            company.plan = payload.plan.value if isinstance(payload.plan, CompanyPlan) else payload.plan
        if payload.max_users is not None:
            company.max_users = payload.max_users
        if payload.is_active is not None:
            company.is_active = payload.is_active
        if payload.contact_email is not None:
            company.contact_email = str(payload.contact_email) if payload.contact_email else None
        if payload.contact_phone is not None:
            company.contact_phone = payload.contact_phone.strip() or None

        self._db.commit()
        return self.get_company(company.id)

