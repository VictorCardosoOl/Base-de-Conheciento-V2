from collections.abc import Iterator
from functools import lru_cache
import os

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import NullPool

from backend.core.config import get_settings


@lru_cache
def get_engine() -> Engine:
    settings = get_settings()
    database_url = settings.DATABASE_URL.get_secret_value()
    is_serverless_or_pooler = (
        os.getenv("VERCEL") == "1" or "pooler.supabase.com" in database_url
    )

    connect_args: dict[str, object] = {"options": "-c timezone=UTC"}
    # Supavisor em modo transaction (:6543) nao suporta prepared statements no psycopg3.
    if ":6543/" in database_url:
        connect_args["prepare_threshold"] = None

    engine_kwargs: dict[str, object] = {
        "pool_pre_ping": True,
        "connect_args": connect_args,
    }
    if is_serverless_or_pooler:
        engine_kwargs["poolclass"] = NullPool

    return create_engine(database_url, **engine_kwargs)


@lru_cache
def get_session_factory() -> sessionmaker[Session]:
    return sessionmaker(bind=get_engine(), expire_on_commit=False)


def get_db() -> Iterator[Session]:
    """Sessão por requisição. Os serviços controlam o commit explicitamente."""
    session = get_session_factory()()
    try:
        yield session
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
