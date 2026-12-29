import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError

import app.models  # noqa: F401 - registers all models with Base.metadata
from app.api.router import router as api_router
from app.core.config import get_settings
from app.database.session import Base, engine
from app.services.ai_client import AIError
from app.services.ml_service import get_ml_service

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
for _noisy in ("httpx2", "google_genai"):  # one or more lines per AI request
    logging.getLogger(_noisy).setLevel(logging.WARNING)
logger = logging.getLogger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    if settings.is_sqlite:
        # Local development needs no migration step. Postgres is managed by
        # Alembic only: `alembic upgrade head`.
        Base.metadata.create_all(bind=engine)
    if not settings.GEMINI_API_KEY:
        logger.warning("GEMINI_API_KEY is not set - AI features are disabled")
    get_ml_service()
    yield


def create_app() -> FastAPI:
    """Application factory - creates and configures the FastAPI instance."""
    application = FastAPI(title=settings.APP_NAME, version=settings.APP_VERSION, lifespan=lifespan)

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_origin_regex=settings.CORS_ORIGIN_REGEX,
        allow_methods=["GET", "POST", "PUT", "DELETE"],
        allow_headers=["Authorization", "Content-Type", "X-Client-Date"],
        expose_headers=["Retry-After"],
        max_age=86400,
    )

    # Handled here (not left to the default 500) so that responses keep their
    # CORS headers and the browser can show the message.
    @application.exception_handler(AIError)
    def on_ai_error(_: Request, exc: AIError):
        return JSONResponse({"detail": str(exc)}, status_code=exc.status_code)

    @application.exception_handler(OperationalError)
    def on_database_error(_: Request, exc: OperationalError):
        logger.error("Database error: %s", exc.orig)
        return JSONResponse(
            {"detail": "The database is temporarily unavailable. Please try again."},
            status_code=503,
        )

    application.include_router(api_router)

    @application.get("/", tags=["root"])
    def root():
        return {"app": settings.APP_NAME, "version": settings.APP_VERSION, "docs": "/docs"}

    return application


app = create_app()
