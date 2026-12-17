import uuid
from datetime import datetime
from pydantic import BaseModel, Field


class CreateArticleRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=250)
    slug: str | None = Field(None, max_length=120)
    summary: str = Field(..., min_length=5, max_length=500)
    content_markdown: str = Field(..., min_length=10)
    category: str = Field(default="POPs", max_length=60)
    complexity: str = Field(default="facil")
    tags: list[str] = Field(default_factory=list)
    allowed_role_ids: list[uuid.UUID] = Field(default_factory=list)
    is_published: bool = True


class UpdateArticleRequest(BaseModel):
    title: str | None = Field(None, min_length=3, max_length=250)
    summary: str | None = Field(None, min_length=5, max_length=500)
    content_markdown: str | None = Field(None, min_length=10)
    category: str | None = Field(None, max_length=60)
    complexity: str | None = None
    tags: list[str] | None = None
    allowed_role_ids: list[uuid.UUID] | None = None
    is_published: bool | None = None


class ArticleOut(BaseModel):
    id: uuid.UUID
    company_id: uuid.UUID | None
    author_id: uuid.UUID | None
    author_name: str | None = None
    slug: str
    title: str
    summary: str
    content_markdown: str
    category: str
    complexity: str
    estimated_reading_minutes: int
    is_published: bool
    allowed_role_ids: list[uuid.UUID] | None
    tags: list[str] | None
    created_at: datetime
    updated_at: datetime


class ArticleListResponse(BaseModel):
    articles: list[ArticleOut]
    total: int

