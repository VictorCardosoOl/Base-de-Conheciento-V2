import uuid
from datetime import datetime
from enum import StrEnum
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint, Uuid, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.models.base import Base, TimestampMixin
from backend.models.company import Company
from backend.models.user import User


class ComplexityLevel(StrEnum):
    FACIL = "facil"
    INTERMEDIARIO = "intermediario"
    AVANCADO = "avancado"


class DatabaseArticle(TimestampMixin, Base):
    """Artigos e Procedimentos Operacionais criados dinamicamente no banco."""

    __tablename__ = "db_articles"
    __table_args__ = (
        UniqueConstraint("company_id", "slug", name="uq_company_article_slug"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid, primary_key=True, default=uuid.uuid4, server_default=text("gen_random_uuid()")
    )
    # Se company_id for NULL, é um artigo público da plataforma SST
    company_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("companies.id", ondelete="CASCADE"), index=True
    )
    company: Mapped[Company | None] = relationship("Company", lazy="joined")

    author_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="SET NULL"), index=True
    )
    author: Mapped[User | None] = relationship("User", lazy="joined")

    slug: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(250), nullable=False)
    summary: Mapped[str] = mapped_column(String(500), nullable=False)
    content_markdown: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(60), nullable=False, default="POPs", index=True)
    
    # Complexidade técnica do procedimento
    complexity: Mapped[str] = mapped_column(
        String(20), nullable=False, default=ComplexityLevel.FACIL.value
    )
    # Tempo estimado de leitura em minutos
    estimated_reading_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=3)

    is_published: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("true"), index=True
    )

    # Restrição de acesso por perfis/cargos da empresa (NULL ou vazio = livre para todos da empresa)
    # Lista de IDs de CompanyRole autorizados a ler este artigo
    allowed_role_ids: Mapped[list[uuid.UUID] | None] = mapped_column(
        ARRAY(Uuid), nullable=True
    )

    # Tags e palavras-chave para busca
    tags: Mapped[list[str] | None] = mapped_column(ARRAY(String(50)), nullable=True)

