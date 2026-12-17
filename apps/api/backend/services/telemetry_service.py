import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from backend.models.telemetry import TelemetryEvent
from backend.models.user import User


class TelemetryService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def record_event(
        self,
        event_type: str,
        user: User | None = None,
        target_id: str | None = None,
        search_term: str | None = None,
        duration_seconds: int | None = None,
        company_id: uuid.UUID | None = None,
    ) -> TelemetryEvent:
        resolved_company_id = company_id
        user_id = None

        if user:
            user_id = user.id
            if resolved_company_id is None:
                resolved_company_id = user.company_id

        event = TelemetryEvent(
            company_id=resolved_company_id,
            user_id=user_id,
            event_type=event_type,
            target_id=target_id,
            search_term=search_term.strip().lower() if search_term else None,
            duration_seconds=duration_seconds,
        )
        self.db.add(event)
        self.db.commit()
        self.db.refresh(event)
        return event

    def get_supervisor_metrics(self, company_id: uuid.UUID) -> dict[str, Any]:
        """Métricas voltadas ao supervisor / cliente corporativo."""
        # Total de usuários cadastrados na empresa
        total_users = (
            self.db.query(func.count(User.id))
            .filter(User.company_id == company_id)
            .scalar()
            or 0
        )

        # Usuários ativos (que tiveram ao menos 1 evento nos últimos 30 dias)
        active_users = (
            self.db.query(func.count(func.distinct(TelemetryEvent.user_id)))
            .filter(
                TelemetryEvent.company_id == company_id,
                TelemetryEvent.user_id.isnot(None),
            )
            .scalar()
            or 0
        )

        # Total de leituras de artigos
        article_reads = (
            self.db.query(func.count(TelemetryEvent.id))
            .filter(
                TelemetryEvent.company_id == company_id,
                TelemetryEvent.event_type == "article_view",
            )
            .scalar()
            or 0
        )

        # Destaques e anotações criadas
        highlights_created = (
            self.db.query(func.count(TelemetryEvent.id))
            .filter(
                TelemetryEvent.company_id == company_id,
                TelemetryEvent.event_type == "highlight_created",
            )
            .scalar()
            or 0
        )

        # Top 5 termos mais buscados
        top_searches_query = (
            self.db.query(
                TelemetryEvent.search_term,
                func.count(TelemetryEvent.id).label("count"),
            )
            .filter(
                TelemetryEvent.company_id == company_id,
                TelemetryEvent.event_type.in_(["search_performed", "search_zero_results"]),
                TelemetryEvent.search_term.isnot(None),
            )
            .group_by(TelemetryEvent.search_term)
            .order_by(desc("count"))
            .limit(5)
            .all()
        )
        top_searches = [
            {"term": row[0], "count": row[1]} for row in top_searches_query
        ]

        # Termos buscados com 0 resultados (gaps de treinamento)
        zero_result_searches_query = (
            self.db.query(
                TelemetryEvent.search_term,
                func.count(TelemetryEvent.id).label("count"),
            )
            .filter(
                TelemetryEvent.company_id == company_id,
                TelemetryEvent.event_type == "search_zero_results",
                TelemetryEvent.search_term.isnot(None),
            )
            .group_by(TelemetryEvent.search_term)
            .order_by(desc("count"))
            .limit(5)
            .all()
        )
        zero_results = [
            {"term": row[0], "count": row[1]} for row in zero_result_searches_query
        ]

        # Top 5 artigos mais acessados
        top_articles_query = (
            self.db.query(
                TelemetryEvent.target_id,
                func.count(TelemetryEvent.id).label("views"),
            )
            .filter(
                TelemetryEvent.company_id == company_id,
                TelemetryEvent.event_type == "article_view",
                TelemetryEvent.target_id.isnot(None),
            )
            .group_by(TelemetryEvent.target_id)
            .order_by(desc("views"))
            .limit(5)
            .all()
        )
        top_articles = [
            {"article_id": row[0], "views": row[1]} for row in top_articles_query
        ]

        # Tempo médio de leitura real (segundos e minutos) em artigos
        avg_reading_seconds = (
            self.db.query(func.avg(TelemetryEvent.duration_seconds))
            .filter(
                TelemetryEvent.company_id == company_id,
                TelemetryEvent.event_type == "article_view",
                TelemetryEvent.duration_seconds.isnot(None),
                TelemetryEvent.duration_seconds >= 5,
            )
            .scalar()
            or 0
        )
        avg_reading_minutes = round(float(avg_reading_seconds) / 60, 1)

        # Procedimentos onde os colaboradores passam mais tempo (retenção / pontos de complexidade)
        longest_readings_query = (
            self.db.query(
                TelemetryEvent.target_id,
                func.avg(TelemetryEvent.duration_seconds).label("avg_sec"),
                func.count(TelemetryEvent.id).label("total_reads"),
            )
            .filter(
                TelemetryEvent.company_id == company_id,
                TelemetryEvent.event_type == "article_view",
                TelemetryEvent.duration_seconds.isnot(None),
                TelemetryEvent.duration_seconds >= 10,
            )
            .group_by(TelemetryEvent.target_id)
            .order_by(desc("avg_sec"))
            .limit(5)
            .all()
        )
        friction_articles = [
            {
                "article_id": row[0],
                "avg_minutes": round(float(row[1]) / 60, 1),
                "total_reads": row[2],
            }
            for row in longest_readings_query
        ]

        adoption_rate = (
            round((active_users / total_users) * 100, 1) if total_users > 0 else 0.0
        )

        return {
            "company_id": str(company_id),
            "total_users": total_users,
            "active_users": active_users,
            "adoption_rate_pct": adoption_rate,
            "total_article_reads": article_reads,
            "total_highlights": highlights_created,
            "avg_reading_minutes": avg_reading_minutes,
            "top_searches": top_searches,
            "gap_searches_zero_results": zero_results,
            "top_articles": top_articles,
            "friction_articles": friction_articles,
        }

    def get_super_admin_metrics(self) -> dict[str, Any]:
        """Métricas globais de carteira de clientes B2B para o Super Admin."""
        # Total global de eventos
        total_events = self.db.query(func.count(TelemetryEvent.id)).scalar() or 0

        # Total de empresas ativas com telemetria
        active_tenants = (
            self.db.query(func.count(func.distinct(TelemetryEvent.company_id)))
            .filter(TelemetryEvent.company_id.isnot(None))
            .scalar()
            or 0
        )

        # Total de buscas realizadas globalmente
        total_searches = (
            self.db.query(func.count(TelemetryEvent.id))
            .filter(
                TelemetryEvent.event_type.in_(["search_performed", "search_zero_results"])
            )
            .scalar()
            or 0
        )

        # Top 10 artigos mais lidos em toda a base
        top_articles_global_query = (
            self.db.query(
                TelemetryEvent.target_id,
                func.count(TelemetryEvent.id).label("views"),
            )
            .filter(
                TelemetryEvent.event_type == "article_view",
                TelemetryEvent.target_id.isnot(None),
            )
            .group_by(TelemetryEvent.target_id)
            .order_by(desc("views"))
            .limit(10)
            .all()
        )
        top_articles_global = [
            {"article_id": row[0], "views": row[1]} for row in top_articles_global_query
        ]

        # Top 10 buscas com 0 resultados globalmente (Gaps para novos artigos no SaaS)
        top_gaps_query = (
            self.db.query(
                TelemetryEvent.search_term,
                func.count(TelemetryEvent.id).label("count"),
            )
            .filter(
                TelemetryEvent.event_type == "search_zero_results",
                TelemetryEvent.search_term.isnot(None),
            )
            .group_by(TelemetryEvent.search_term)
            .order_by(desc("count"))
            .limit(10)
            .all()
        )
        content_gaps = [{"term": row[0], "count": row[1]} for row in top_gaps_query]

        return {
            "total_events": total_events,
            "active_tenants": active_tenants,
            "total_searches": total_searches,
            "top_articles_global": top_articles_global,
            "content_gaps_global": content_gaps,
        }

