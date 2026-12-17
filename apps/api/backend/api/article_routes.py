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
from backend.schemas.article_schemas import (
    ArticleListResponse,
    ArticleOut,
    CreateArticleRequest,
    UpdateArticleRequest,
)
from backend.schemas.user_schemas import ErrorResponse
from backend.services.article_database_service import ArticleDatabaseService
from sqlalchemy.orm import Session

router = APIRouter(prefix="/articles-db", tags=["Artigos e Procedimentos (Banco)"])

_ERRORS: dict[int | str, dict[str, Any]] = {
    401: {"model": ErrorResponse, "description": "Não autenticado"},
    403: {"model": ErrorResponse, "description": "Permissão negada / Artigo restrito para este perfil"},
    404: {"model": ErrorResponse, "description": "Artigo não encontrado"},
}


def get_article_service(db: Session = Depends(get_db)) -> ArticleDatabaseService:
    return ArticleDatabaseService(db)


def _to_article_out(a: Any) -> ArticleOut:
    return ArticleOut(
        id=a.id,
        company_id=a.company_id,
        author_id=a.author_id,
        author_name=a.author.display_name if a.author else None,
        slug=a.slug,
        title=a.title,
        summary=a.summary,
        content_markdown=a.content_markdown,
        category=a.category,
        complexity=a.complexity,
        estimated_reading_minutes=a.estimated_reading_minutes,
        is_published=a.is_published,
        allowed_role_ids=a.allowed_role_ids,
        tags=a.tags,
        created_at=a.created_at,
        updated_at=a.updated_at,
    )


@router.get(
    "",
    response_model=ArticleListResponse,
    summary="Listar artigos acessíveis ao usuário (Multi-Tenant & RBAC)",
)
def list_articles(
    category: str | None = Query(default=None),
    user: User | None = Depends(get_optional_user),
    service: ArticleDatabaseService = Depends(get_article_service),
) -> ArticleListResponse:
    articles = service.list_accessible_articles(user=user, category=category)
    out = [_to_article_out(a) for a in articles]
    return ArticleListResponse(articles=out, total=len(out))


@router.get(
    "/{slug_or_id}",
    response_model=ArticleOut,
    summary="Obter artigo por Slug ou ID com checagem de permissão",
    responses=_ERRORS,
)
def get_article(
    slug_or_id: str,
    user: User | None = Depends(get_optional_user),
    service: ArticleDatabaseService = Depends(get_article_service),
) -> ArticleOut:
    article = service.get_article_by_slug_or_id(slug_or_id, user=user)
    return _to_article_out(article)


@router.post(
    "",
    response_model=ArticleOut,
    status_code=status.HTTP_201_CREATED,
    summary="Criar novo artigo/procedimento no banco",
    responses=_ERRORS,
)
def create_article(
    payload: CreateArticleRequest,
    user: User = Depends(require_role(Role.ADMIN, Role.EDITOR)),
    service: ArticleDatabaseService = Depends(get_article_service),
) -> ArticleOut:
    article = service.create_article(
        user=user,
        title=payload.title,
        summary=payload.summary,
        content_markdown=payload.content_markdown,
        category=payload.category,
        complexity=payload.complexity,
        slug=payload.slug,
        tags=payload.tags,
        allowed_role_ids=payload.allowed_role_ids,
        is_published=payload.is_published,
    )
    return _to_article_out(article)


@router.put(
    "/{article_id}",
    response_model=ArticleOut,
    summary="Atualizar artigo no banco",
    responses=_ERRORS,
)
def update_article(
    article_id: uuid.UUID,
    payload: UpdateArticleRequest,
    user: User = Depends(require_role(Role.ADMIN, Role.EDITOR)),
    service: ArticleDatabaseService = Depends(get_article_service),
) -> ArticleOut:
    article = service.update_article(
        article_id=article_id,
        user=user,
        title=payload.title,
        summary=payload.summary,
        content_markdown=payload.content_markdown,
        category=payload.category,
        complexity=payload.complexity,
        tags=payload.tags,
        allowed_role_ids=payload.allowed_role_ids,
        is_published=payload.is_published,
    )
    return _to_article_out(article)


@router.delete(
    "/{article_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Excluir artigo do banco",
    responses=_ERRORS,
)
def delete_article(
    article_id: uuid.UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.EDITOR)),
    service: ArticleDatabaseService = Depends(get_article_service),
) -> None:
    service.delete_article(article_id=article_id, user=user)

