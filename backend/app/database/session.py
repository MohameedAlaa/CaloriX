from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import get_settings

settings = get_settings()

if settings.is_sqlite:
    engine_options = {"connect_args": {"check_same_thread": False}}
else:
    # Supabase's pooler allows a limited number of clients and drops idle
    # connections, hence the small pool and the liveness checks.
    engine_options = {
        "pool_size": 5,
        "max_overflow": 5,
        "pool_pre_ping": True,
        "pool_recycle": 300,
        "connect_args": {"connect_timeout": 10},
    }

engine = create_engine(settings.DATABASE_URL, **engine_options)

SessionLocal = sessionmaker(autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """Declarative base for all ORM models."""


def get_db():
    """FastAPI dependency that yields a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
