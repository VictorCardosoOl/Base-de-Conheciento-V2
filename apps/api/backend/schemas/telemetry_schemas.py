import uuid
from typing import Any

from pydantic import BaseModel, Field


class IngestTelemetryRequest(BaseModel):
    event_type: str = Field(..., max_length=64, description="Tipo do evento")
    target_id: str | None = Field(None, max_length=128, description="ID do artigo ou recurso alvo")
    search_term: str | None = Field(None, max_length=256, description="Termo pesquisado")
    duration_seconds: int | None = Field(None, ge=0, description="Duração da leitura em segundos")


class TelemetrySuccessResponse(BaseModel):
    status: str = "recorded"
    event_id: str

