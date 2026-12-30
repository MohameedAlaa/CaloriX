from functools import lru_cache
from typing import Annotated

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

INSECURE_SECRET_KEYS = {
    "",
    "change-me",
    "CHANGE-ME-IN-PRODUCTION-USE-OPENSSL-RAND-HEX-32",
    "change-me-run-openssl-rand-hex-32",
}


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # ── App ──────────────────────────────────────────────────────────
    APP_NAME: str = "CaloriX"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    # ── Database ─────────────────────────────────────────────────────
    DATABASE_URL: str = "sqlite:///./calorixx.db"

    # ── JWT / Auth ───────────────────────────────────────────────────
    SECRET_KEY: str = "change-me"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # ── Google sign-in and emailed codes (each is off while its keys are empty)
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_JWKS_URL: str = "https://www.googleapis.com/oauth2/v3/certs"
    GMAIL_SCRIPT_URL: str = ""  # the web app made from gmail_sender.gs; used before Brevo
    BREVO_API_KEY: str = ""
    BREVO_API_URL: str = "https://api.brevo.com/v3"
    EMAIL_FROM: str = ""  # empty = the verified sender of the Brevo account

    # ── CORS ─────────────────────────────────────────────────────────
    CORS_ORIGINS: Annotated[list[str], NoDecode] = ["http://localhost:5173"]
    # Optional, e.g. ^https://calorix-.*\.vercel\.app$ for preview deployments
    CORS_ORIGIN_REGEX: str | None = None

    # ── AI / LLM ─────────────────────────────────────────────────────
    GEMINI_API_KEY: str = ""
    GEMINI_MODELS: Annotated[list[str], NoDecode] = [
        "gemini-3.8-flash",
        "gemini-3.5-flash-lite",  # the quickest, for when the first is overloaded
        "gemini-3.5-flash",
        "gemini-flash-latest",
    ]
    GEMINI_TIMEOUT_SECONDS: int = 25  # per model; the site waits 120 s in all
    AI_REQUESTS_PER_HOUR: int = 60

    @field_validator("CORS_ORIGINS", "GEMINI_MODELS", mode="before")
    @classmethod
    def _split_list(cls, value):
        """Accept both `a,b` and `["a","b"]`."""
        if isinstance(value, str):
            value = value.strip().strip("[]").split(",")
        return [
            item.strip().strip("\"'").rstrip("/") for item in value if item.strip().strip("\"'")
        ]

    @field_validator("GOOGLE_CLIENT_ID", "GMAIL_SCRIPT_URL", "BREVO_API_KEY", "EMAIL_FROM")
    @classmethod
    def _strip(cls, value: str) -> str:
        return value.strip()  # pasted into a dashboard

    @field_validator("DATABASE_URL")
    @classmethod
    def _normalize_database_url(cls, url: str) -> str:
        """Dashboards hand out postgres:// URLs, which SQLAlchemy rejects."""
        url = url.strip()
        for prefix in ("postgres://", "postgresql://"):
            if url.startswith(prefix):
                url = "postgresql+psycopg2://" + url[len(prefix) :]
        if ".supabase.co" in url and "sslmode=" not in url:
            url += ("&" if "?" in url else "?") + "sslmode=require"
        return url

    @model_validator(mode="after")
    def _require_real_secret(self):
        if not self.DEBUG and self.SECRET_KEY in INSECURE_SECRET_KEYS:
            raise ValueError(
                "SECRET_KEY must be set to a random value when DEBUG is false "
                '(python -c "import secrets; print(secrets.token_hex(32))")'
            )
        return self

    @property
    def email_configured(self) -> bool:
        return bool(self.GMAIL_SCRIPT_URL or self.BREVO_API_KEY)

    @property
    def is_sqlite(self) -> bool:
        return self.DATABASE_URL.startswith("sqlite")


@lru_cache
def get_settings() -> Settings:
    """Cached settings singleton."""
    return Settings()
