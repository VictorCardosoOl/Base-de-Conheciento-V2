import uuid
from typing import Any

from fastapi import APIRouter, Depends, Query, status

from backend.dependencies.dependencies import (
    get_active_user,
    get_db,
    get_optional_user,
    require_role,
)
from backend.models.user import Role, User
from backend.schemas.telemetry_schemas import IngestTelemetryRequest, TelemetrySuccessResponse
from backend.schemas.user_schemas import ErrorResponse
from backend.services.telemetry_service import TelemetryService
from sqlalchemy.orm import Session

router = APIRouter(tags=["Telemetria e Métricas"])

_ERRORS: dict[int | str, dict[str, Any]] = {
    401: {"model": ErrorResponse, "description": "Não autenticado"},
    403: {"model": ErrorResponse, "description": "Permissão negada"},
}


def get_telemetry_service(db: Session = Depends(get_db)) -> TelemetryService:
    return TelemetryService(db)


@router.post(
    "/telemetry/events",
    response_model=TelemetrySuccessResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Ingerir evento de telemetria",
)
def ingest_event(
    payload: IngestTelemetryRequest,
    user: User | None = Depends(get_optional_user),
    service: TelemetryService = Depends(get_telemetry_service),
) -> TelemetrySuccessResponse:
    """Coleta assíncrona/não-bloqueante de telemetria do frontend."""
    event = service.record_event(
        event_type=payload.event_type,
        user=user,
        target_id=payload.target_id,
        search_term=payload.search_term,
        duration_seconds=payload.duration_seconds,
    )
    return TelemetrySuccessResponse(status="recorded", event_id=str(event.id))


@router.get(
    "/admin/telemetry/metrics",
    summary="Métricas Globais da Carteira B2B (Super Admin)",
    responses=_ERRORS,
)
def get_global_metrics(
    user: User = Depends(require_role(Role.ADMIN)),
    service: TelemetryService = Depends(get_telemetry_service),
) -> dict[str, Any]:
    """Retorna métricas da carteira para o Super Admin."""
    return service.get_super_admin_metrics()


@router.get(
    "/admin/telemetry/company-metrics",
    summary="Métricas de Adoção e Consumo da Empresa (Supervisor e Admin)",
    responses=_ERRORS,
)
def get_company_metrics(
    company_id: uuid.UUID | None = Query(default=None),
    user: User = Depends(require_role(Role.ADMIN, Role.EDITOR)),
    service: TelemetryService = Depends(get_telemetry_service),
) -> dict[str, Any]:
    """Retorna métricas de telemetria isoladas para o cliente corporativo."""
    target_company_id = user.company_id
    if user.role == Role.ADMIN.value and company_id is not None:
        target_company_id = company_id

    if not target_company_id:
        return {
            "error": "Nenhuma empresa associada",
            "total_users": 0,
            "active_users": 0,
            "adoption_rate_pct": 0.0,
            "total_article_reads": 0,
            "total_highlights": 0,
            "top_searches": [],
            "gap_searches_zero_results": [],
            "top_articles": [],
        }

    return service.get_supervisor_metrics(target_company_id)
