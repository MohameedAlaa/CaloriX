import pytest

from app.core.config import Settings
from app.core.security import create_refresh_token
from app.database.session import Base, engine
from app.models.user import User

ACCOUNT = {"username": "mona", "email": "Mona@Example.com", "password": "correct-horse"}


def register(client, **changes):
    return client.post("/api/v1/auth/register", json={**ACCOUNT, **changes})


def login(client, email="mona@example.com", password="correct-horse"):
    return client.post("/api/v1/auth/login", json={"email": email, "password": password})


def test_register_login_me(client):
    created = register(client)
    assert created.status_code == 201
    assert "password" not in created.text
    token = login(client, "MONA@example.com").json()["access_token"]
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.json()["email"] == "mona@example.com"


def test_email_is_unique_regardless_of_case(client):
    register(client)
    assert register(client, username="other", email="MONA@example.com").status_code == 409
    assert register(client, email="other@example.com").status_code == 409


@pytest.mark.parametrize(
    "changes", [{"password": "short"}, {"username": "ab"}, {"username": "<b>x</b>"}, {"email": "x"}]
)
def test_invalid_registration(client, changes):
    assert register(client, **changes).status_code == 422


def test_password_longer_than_bcrypt_limit(client):
    password = "كلمة-سر-طويلة-" * 8
    assert register(client, password=password).status_code == 201
    assert login(client, password=password).status_code == 200


def test_wrong_password_and_unknown_user_look_the_same(client):
    register(client)
    wrong, unknown = login(client, password="nope"), login(client, "who@example.com")
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_repeated_failures_are_limited(client):
    register(client)
    for _ in range(10):
        assert login(client, password="nope").status_code == 401
    limited = login(client)
    assert limited.status_code == 429
    assert int(limited.headers["Retry-After"]) > 0


def test_refresh_flow_and_token_types(client):
    register(client)
    tokens = login(client).json()

    refresh_as_access = {"Authorization": f"Bearer {tokens['refresh_token']}"}
    assert client.get("/api/v1/auth/me", headers=refresh_as_access).status_code == 401
    access_as_refresh = {"refresh_token": tokens["access_token"]}
    assert client.post("/api/v1/auth/refresh", json=access_as_refresh).status_code == 401

    renewed = client.post(
        "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
    ).json()
    headers = {"Authorization": f"Bearer {renewed['access_token']}"}
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 200


def test_refresh_for_missing_user(client):
    body = {"refresh_token": create_refresh_token(User(id=999_999, hashed_password="x"))}
    assert client.post("/api/v1/auth/refresh", json=body).status_code == 401


def bearer(tokens):
    return {"Authorization": f"Bearer {tokens['access_token']}"}


def test_change_password_ends_other_sessions(client):
    register(client)
    old = login(client).json()

    def change(current, new):
        body = {"current_password": current, "new_password": new}
        return client.post("/api/v1/auth/password", json=body, headers=bearer(old))

    assert change("nope", "battery-staple").status_code == 400
    assert change("correct-horse", "short").status_code == 422
    new = change("correct-horse", "battery-staple").json()

    assert client.get("/api/v1/auth/me", headers=bearer(new)).status_code == 200
    assert client.get("/api/v1/auth/me", headers=bearer(old)).status_code == 401
    old_refresh = {"refresh_token": old["refresh_token"]}
    assert client.post("/api/v1/auth/refresh", json=old_refresh).status_code == 401
    assert login(client).status_code == 401
    assert login(client, password="battery-staple").status_code == 200


def test_delete_account_removes_everything(client, user, profile, add_meal, sign_up):
    add_meal()
    session = client.post("/api/v1/ai-chat/sessions", json={}, headers=user).json()
    message = {"message": "hello"}
    url = f"/api/v1/ai-chat/sessions/{session['id']}/message"
    assert client.post(url, json=message, headers=user).is_success

    def delete(password):
        body = {"password": password}
        return client.post("/api/v1/auth/delete-account", json=body, headers=user).status_code

    assert delete("nope") == 400
    assert delete("correct-horse") == 204
    assert client.get("/api/v1/auth/me", headers=user).status_code == 401
    with engine.connect() as connection:
        for table in Base.metadata.sorted_tables:
            assert connection.execute(table.select()).first() is None, table.name
    assert sign_up()  # the address can be used again


def test_wrong_current_password_is_limited(client, user):
    body = {"current_password": "nope", "new_password": "battery-staple"}
    codes = [
        client.post("/api/v1/auth/password", json=body, headers=user).status_code for _ in range(11)
    ]
    assert codes == [400] * 10 + [429]


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("get", "/meals"),
        ("get", "/metrics"),
        ("get", "/profile"),
        ("get", "/ml/foods?q=egg"),
        ("get", "/ai-chat/sessions"),
        ("post", "/ai/suggest-meals"),
        ("post", "/ai/analyze-image"),
    ],
)
def test_everything_requires_sign_in(client, method, path):
    assert getattr(client, method)(f"/api/v1{path}").status_code == 401


def test_cors(client):
    def preflight(origin):
        return client.options(
            "/api/v1/meals",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "PUT",
                "Access-Control-Request-Headers": "authorization,x-client-date",
            },
        )

    allowed = "https://calorix-nutrition.vercel.app"
    assert preflight(allowed).headers["access-control-allow-origin"] == allowed
    assert "access-control-allow-origin" not in preflight("https://evil.example").headers


def test_settings():
    with pytest.raises(ValueError, match="SECRET_KEY"):
        Settings(_env_file=None, DEBUG=False, SECRET_KEY="change-me")
    settings = Settings(
        _env_file=None,
        DEBUG=True,
        DATABASE_URL="postgres://postgres.ref:pw@aws-0-eu.pooler.supabase.com:5432/postgres",
        CORS_ORIGINS='["https://a.example/", "https://b.example"]',
    )
    assert settings.DATABASE_URL == (
        "postgresql+psycopg2://postgres.ref:pw@aws-0-eu.pooler.supabase.com:5432/postgres"
        "?sslmode=require"
    )
    assert settings.CORS_ORIGINS == ["https://a.example", "https://b.example"]
