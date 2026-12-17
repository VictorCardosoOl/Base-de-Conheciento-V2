import math
import re
import unicodedata
import uuid
from typing import Sequence

from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session

from backend.core.errors import ConflictError, ForbiddenError, NotFoundError
from backend.models.database_article import ComplexityLevel, DatabaseArticle
from backend.models.user import User


def generate_slug(text: str) -> str:
    slug = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^\w\s-]", "", slug.lower().strip())
    return re.sub(r"[-\s]+", "-", slug)


def estimate_reading_time(markdown_text: str) -> int:
    words = len(re.findall(r"\w+", markdown_text))
    # Média de leitura: 180 palavras por minuto
    minutes = math.ceil(words / 180)
    return max(1, minutes)


class ArticleDatabaseService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_accessible_articles(
        self, user: User | None, category: str | None = None
    ) -> list[DatabaseArticle]:
        """Lista artigos do banco acessíveis ao usuário respeitando multi-tenant e RBAC."""
        query = select(DatabaseArticle).where(DatabaseArticle.is_published.is_(True))

        if not user:
            # Usuário anônimo/visitante só vê artigos públicos da plataforma (company_id is NULL)
            query = query.where(
                DatabaseArticle.company_id.is_(None),
                or_(
                    DatabaseArticle.allowed_role_ids.is_(None),
                    DatabaseArticle.allowed_role_ids == [],
                ),
            )
        elif user.role == "admin" and not user.company_id:
            # Super Admin global vê tudo
            pass
        elif user.role in ("admin", "editor") and user.company_id:
            # Supervisor / Editor da empresa vê todos os artigos da sua empresa e os globais
            query = query.where(
                or_(
                    DatabaseArticle.company_id == user.company_id,
                    DatabaseArticle.company_id.is_(None),
                )
            )
        else:
            # Colaborador comum da empresa
            # Vê artigos da empresa e públicos, MAS se o artigo tiver restrição de cargo,
            # ele precisa ter o custom_role_id na lista allowed_role_ids
            company_filter = or_(
                DatabaseArticle.company_id == user.company_id,
                DatabaseArticle.company_id.is_(None),
            )
            role_filter = or_(
                DatabaseArticle.allowed_role_ids.is_(None),
                DatabaseArticle.allowed_role_ids == [],
            )
            if user.custom_role_id:
                # Inclui se o custom_role_id estiver no array allowed_role_ids
                role_filter = or_(
                    role_filter,
                    DatabaseArticle.allowed_role_ids.contains([user.custom_role_id]),
                )

            query = query.where(and_(company_filter, role_filter))

        if category:
            query = query.where(func.lower(DatabaseArticle.category) == category.strip().lower())

        query = query.order_by(DatabaseArticle.created_at.desc())
        return list(self.db.scalars(query).all())

    def get_article_by_slug_or_id(
        self, slug_or_id: str, user: User | None
    ) -> DatabaseArticle:
        # Tenta buscar por UUID ou por Slug
        try:
            art_id = uuid.UUID(slug_or_id)
            stmt = select(DatabaseArticle).where(DatabaseArticle.id == art_id)
        except ValueError:
            stmt = select(DatabaseArticle).where(DatabaseArticle.slug == slug_or_id)

        article = self.db.scalars(stmt).first()
        if not article:
            raise NotFoundError("Artigo não encontrado")

        # Verifica autorização de leitura
        if not article.is_published:
            if not user or (user.role not in ("admin", "editor")):
                raise NotFoundError("Artigo não encontrado")

        if article.company_id:
            if not user or (user.company_id != article.company_id and user.role != "admin"):
                raise ForbiddenError("Você não tem acesso a este artigo corporativo")

        if article.allowed_role_ids and len(article.allowed_role_ids) > 0:
            if user:
                # Admins e supervisores da empresa ignoram restrição de role
                if user.role not in ("admin", "editor"):
                    if not user.custom_role_id or user.custom_role_id not in article.allowed_role_ids:
                        raise ForbiddenError("Seu perfil/cargo não possui permissão para visualizar este procedimento")
            else:
                raise ForbiddenError("Autenticação necessária para ler este procedimento restrito")

        return article

    def create_article(
        self,
        user: User,
        title: str,
        summary: str,
        content_markdown: str,
        category: str = "POPs",
        complexity: str = "facil",
        slug: str | None = None,
        tags: Sequence[str] | None = None,
        allowed_role_ids: Sequence[uuid.UUID] | None = None,
        is_published: bool = True,
    ) -> DatabaseArticle:
        final_slug = slug.strip() if slug else generate_slug(title)
        
        # Unicidade por empresa
        existing = self.db.scalars(
            select(DatabaseArticle).where(
                DatabaseArticle.company_id == user.company_id,
                DatabaseArticle.slug == final_slug,
            )
        ).first()
        if existing:
            final_slug = f"{final_slug}-{uuid.uuid4().hex[:6]}"

        estimated_minutes = estimate_reading_time(content_markdown)

        article = DatabaseArticle(
            company_id=user.company_id,
            author_id=user.id,
            slug=final_slug,
            title=title.strip(),
            summary=summary.strip(),
            content_markdown=content_markdown.strip(),
            category=category.strip(),
            complexity=complexity,
            estimated_reading_minutes=estimated_minutes,
            tags=list(tags) if tags else [],
            allowed_role_ids=list(allowed_role_ids) if allowed_role_ids else [],
            is_published=is_published,
        )
        self.db.add(article)
        self.db.commit()
        self.db.refresh(article)
        return article

    def update_article(
        self,
        article_id: uuid.UUID,
        user: User,
        title: str | None = None,
        summary: str | None = None,
        content_markdown: str | None = None,
        category: str | None = None,
        complexity: str | None = None,
        tags: Sequence[str] | None = None,
        allowed_role_ids: Sequence[uuid.UUID] | None = None,
        is_published: bool | None = None,
    ) -> DatabaseArticle:
        article = self.db.scalars(
            select(DatabaseArticle).where(DatabaseArticle.id == article_id)
        ).first()
        if not article:
            raise NotFoundError("Artigo não encontrado")

        # Apenas supervisor da empresa ou admin da plataforma pode editar
        if user.role != "admin" and article.company_id != user.company_id:
            raise ForbiddenError("Sem permissão para editar este artigo")

        if title is not None:
            article.title = title.strip()
        if summary is not None:
            article.summary = summary.strip()
        if content_markdown is not None:
            article.content_markdown = content_markdown.strip()
            article.estimated_reading_minutes = estimate_reading_time(article.content_markdown)
        if category is not None:
            article.category = category.strip()
        if complexity is not None:
            article.complexity = complexity
        if tags is not None:
            article.tags = list(tags)
        if allowed_role_ids is not None:
            article.allowed_role_ids = list(allowed_role_ids)
        if is_published is not None:
            article.is_published = is_published

        self.db.commit()
        self.db.refresh(article)
        return article

    def delete_article(self, article_id: uuid.UUID, user: User) -> None:
        article = self.db.scalars(
            select(DatabaseArticle).where(DatabaseArticle.id == article_id)
        ).first()
        if not article:
            raise NotFoundError("Artigo não encontrado")

        if user.role != "admin" and article.company_id != user.company_id:
            raise ForbiddenError("Sem permissão para excluir este artigo")

        self.db.delete(article)
        self.db.commit()

