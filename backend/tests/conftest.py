"""Test setup. Uses SQLite by default; set TEST_DATABASE_URL to run the same
tests against Postgres, where the schema is created by the real migrations."""

import os
import tempfile

from tests.fake_accounts import FakeAccounts
from tests.fake_gemini import FakeGemini

fake_gemini = FakeGemini().start()
fake_accounts = FakeAccounts().start()

os.environ.update(
    DEBUG="true",
    SECRET_KEY="test-secret-key-that-is-long-enough-for-hs256",
    DATABASE_URL=os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{tempfile.mkdtemp()}/test.db",
    CORS_ORIGINS="https://calorix-nutrition.vercel.app,http://localhost:5173",
    GEMINI_API_KEY="fake-key",
    GEMINI_MODELS="model-a,model-b",
    GOOGLE_GEMINI_BASE_URL=fake_gemini.url,
    GOOGLE_JWKS_URL=f"{fake_accounts.url}/certs",
    BREVO_API_URL=f"{fake_accounts.url}/email",
)

import pytest  # noqa: E402
from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.api.v1 import auth as auth_routes  # noqa: E402
from app.auth.dependencies import ai_limiter  # noqa: E402
from app.core.config import get_settings  # noqa: E402
from app.database.session import Base, engine  # noqa: E402
from app.main import app  # noqa: E402

PROFILE = {
    "age": 30,
    "gender": "Male",
    "height_cm": 180,
    "weight_kg": 80,
    "activity_level": "Moderately Active",
    "goal": "Maintenance",
}


@pytest.fixture(scope="session")
def client():
    if engine.dialect.name == "postgresql":
        command.upgrade(Config("alembic.ini"), "head")
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(autouse=True)
def clean(client):
    with engine.begin() as connection:
        for table in reversed(Base.metadata.sorted_tables):
            connection.execute(table.delete())
    for limiter in (
        auth_routes.ip_limiter,
        auth_routes.failed_login_limiter,
        auth_routes.email_limiter,
        ai_limiter,
    ):
        limiter.reset()
    fake_gemini.reset()
    fake_accounts.reset()


@pytest.fixture
def gemini():
    return fake_gemini


@pytest.fixture
def mailbox(monkeypatch):
    """Turn email on. Sent messages land in `mailbox.emails`."""
    monkeypatch.setattr(get_settings(), "BREVO_API_KEY", "fake-key")
    monkeypatch.setattr(get_settings(), "EMAIL_FROM", "hello@calorix.example")
    return fake_accounts


@pytest.fixture
def google(monkeypatch):
    """Turn Google sign-in on. `google.credential(...)` is what its button returns."""
    monkeypatch.setattr(get_settings(), "GOOGLE_CLIENT_ID", fake_accounts.CLIENT_ID)
    return fake_accounts


@pytest.fixture
def sign_up(client):
    """Create an account and return its auth headers."""

    def _sign_up(name="mona"):
        account = {"email": f"{name}@example.com", "password": "correct-horse"}
        assert client.post("/api/v1/auth/register", json={**account, "username": name}).is_success
        token = client.post("/api/v1/auth/login", json=account).json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    return _sign_up


@pytest.fixture
def user(sign_up):
    return sign_up()


@pytest.fixture
def profile(client, user):
    response = client.post("/api/v1/profile", json=PROFILE, headers=user)
    assert response.status_code == 200
    return response.json()


@pytest.fixture
def add_meal(client, user):
    def _add_meal(**fields):
        meal = {
            "food_name": "Rice",
            "calories": 200,
            "protein": 4,
            "carbs": 44,
            "fat": 0.5,
            "meal_type": "Lunch",
            "meal_date": "2026-01-15",
        }
        response = client.post("/api/v1/meals", json={**meal, **fields}, headers=user)
        assert response.status_code == 201, response.text
        return response.json()

    return _add_meal
