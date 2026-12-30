"""Email codes and Google sign-in."""

from datetime import UTC, datetime

import pytest

from app.core.config import get_settings
from app.database.session import engine
from app.models.email_challenge import EmailChallenge
from app.models.user import User

EXPIRED = datetime(2020, 1, 1, tzinfo=UTC)
AUTH = "/api/v1/auth"
MONA = {"username": "mona", "email": "mona@gmail.com", "password": "correct-horse"}


def post(client, path, headers=None, **body):
    return client.post(f"{AUTH}/{path}", json=body, headers=headers)


def me(client, tokens):
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}
    return client.get(f"{AUTH}/me", headers=headers).json()


def login(client, password="correct-horse", email=MONA["email"]):
    return post(client, "login", email=email, password=password)


def verify(client, challenge, code, **extra):
    return post(client, "code/verify", challenge_id=challenge["challenge_id"], code=code, **extra)


def wrong(code):
    return f"{(int(code) + 1) % 1_000_000:06d}"


@pytest.fixture
def mona(client, mailbox):
    """A verified account with a password."""
    challenge = post(client, "register", **MONA).json()
    return verify(client, challenge, mailbox.code()).json()


# ── What the sign-in pages may offer ─────────────────────────────────
def test_config_without_keys(client):
    assert client.get(f"{AUTH}/config").json() == {"google_client_id": None, "email_codes": False}


def test_config_with_keys(client, mailbox, google):
    config = client.get(f"{AUTH}/config").json()
    assert config == {"google_client_id": google.CLIENT_ID, "email_codes": True}


def test_without_email_registration_signs_in_and_codes_are_off(client):
    assert me(client, post(client, "register", **MONA).json())["email"] == MONA["email"]
    assert post(client, "code", email=MONA["email"], purpose="login").status_code == 503


# ── Sign up ──────────────────────────────────────────────────────────
def test_sign_up_needs_the_emailed_code(client, mailbox):
    response = post(client, "register", **MONA)
    challenge = response.json()
    assert "access_token" not in challenge
    assert login(client).status_code == 401  # no account yet

    [email] = mailbox.emails
    code = mailbox.code()
    assert mailbox.api_keys == ["fake-key"]
    assert email["to"] == [{"email": MONA["email"]}]
    assert email["sender"] == {"name": "CaloriX", "email": "hello@calorix.example"}
    assert code in email["htmlContent"]
    assert code not in response.text

    assert verify(client, challenge, wrong(code)).status_code == 400
    user = me(client, verify(client, challenge, code).json())
    assert (user["username"], user["has_password"]) == ("mona", True)
    assert login(client).json()["access_token"]


def test_a_code_works_once(client, mailbox, mona):
    challenge = post(client, "code", email=MONA["email"], purpose="login").json()
    assert verify(client, challenge, mailbox.code()).is_success
    assert verify(client, challenge, mailbox.code()).status_code == 400


def test_a_code_only_completes_the_sign_up_it_was_sent_for(client, mailbox):
    theirs = post(client, "register", **MONA).json()
    their_code = mailbox.code()
    attacker = {**MONA, "username": "mallory", "password": "attacker-password"}
    assert post(client, "register", **attacker).is_success

    assert verify(client, theirs, their_code).is_success
    assert login(client).is_success
    assert login(client, "attacker-password").status_code == 401


def test_username_taken_while_waiting_for_the_code(client, mailbox):
    first = post(client, "register", **MONA).json()
    first_code = mailbox.code()
    second = post(client, "register", **{**MONA, "email": "other@gmail.com"}).json()
    assert verify(client, second, mailbox.code()).is_success
    assert verify(client, first, first_code).status_code == 409


def test_code_expires(client, mailbox):
    challenge = post(client, "register", **MONA).json()
    with engine.begin() as connection:
        connection.execute(EmailChallenge.__table__.update().values(expires_at=EXPIRED))
    assert verify(client, challenge, mailbox.code()).status_code == 400


def test_five_wrong_codes_end_the_attempt(client, mailbox):
    challenge = post(client, "register", **MONA).json()
    code = mailbox.code()
    for _ in range(5):
        assert verify(client, challenge, wrong(code)).status_code == 400
    assert verify(client, challenge, code).status_code == 400


def test_resend_replaces_the_code(client, mailbox):
    challenge = post(client, "register", **MONA).json()
    old = mailbox.code()
    assert post(client, "code/resend", challenge_id=challenge["challenge_id"]).is_success
    assert len(mailbox.emails) == 2
    if old != mailbox.code():
        assert verify(client, challenge, old).status_code == 400
    assert verify(client, challenge, mailbox.code()).is_success


def test_resend_for_unknown_challenge(client, mailbox):
    assert post(client, "code/resend", challenge_id="nope").status_code == 400
    assert not mailbox.emails


def test_emails_per_address_are_limited(client, mailbox):
    codes = [post(client, "register", **MONA).status_code for _ in range(6)]
    assert codes[-1] == 429
    assert len(mailbox.emails) == 5


def test_email_service_failure_is_reported(client, mailbox):
    mailbox.email_status = 401
    assert post(client, "register", **MONA).status_code == 503
    mailbox.email_status = 201
    challenge = post(client, "register", **MONA).json()
    assert verify(client, challenge, mailbox.code()).is_success


# ── Sign in with a code ──────────────────────────────────────────────
def test_sign_in_with_a_code(client, mailbox, mona):
    challenge = post(client, "code", email="Mona@Gmail.com", purpose="login").json()
    assert me(client, verify(client, challenge, mailbox.code()).json())["username"] == "mona"
    assert login(client).is_success  # the password still works


def test_unknown_address_gets_the_same_answer_and_no_email(client, mailbox):
    response = post(client, "code", email="nobody@gmail.com", purpose="login")
    assert response.is_success
    assert response.json().keys() == {"challenge_id", "email", "expires_in"}
    assert not mailbox.emails
    assert verify(client, response.json(), "000000").status_code == 400


def test_account_from_before_email_confirms_it_at_the_next_sign_in(client, request):
    assert post(client, "register", **MONA).is_success
    mailbox = request.getfixturevalue("mailbox")
    challenge = login(client).json()
    assert "access_token" not in challenge
    assert verify(client, challenge, mailbox.code()).is_success
    assert login(client).json()["access_token"]


def test_code_sign_in_drops_a_password_set_by_someone_unconfirmed(client, request):
    """Whoever registered the address first never proved it was theirs."""
    old = post(client, "register", **MONA).json()
    mailbox = request.getfixturevalue("mailbox")
    challenge = post(client, "code", email=MONA["email"], purpose="login").json()
    tokens = verify(client, challenge, mailbox.code()).json()
    assert me(client, tokens)["has_password"] is False
    assert login(client).status_code == 401
    assert "email" not in me(client, old)


# ── Forgotten password ───────────────────────────────────────────────
def test_reset_password(client, mailbox, mona):
    challenge = post(client, "code", email=MONA["email"], purpose="reset").json()
    code = mailbox.code()
    assert verify(client, challenge, code).status_code == 422
    assert verify(client, challenge, code, new_password="short").status_code == 422
    tokens = verify(client, challenge, code, new_password="battery-staple").json()

    assert me(client, tokens)["username"] == "mona"
    assert "email" not in me(client, mona)  # other devices are signed out
    assert login(client).status_code == 401
    assert login(client, "battery-staple").is_success


def test_deactivated_account_cannot_use_codes(client, mailbox, mona):
    challenge = post(client, "code", email=MONA["email"], purpose="login").json()
    with engine.begin() as connection:
        connection.execute(User.__table__.update().values(is_active=False))
    assert verify(client, challenge, mailbox.code()).status_code == 403


# ── Google ───────────────────────────────────────────────────────────
def test_google_creates_an_account_then_signs_in_to_it(client, google):
    first = me(client, post(client, "google", credential=google.credential()).json())
    assert first["email"] == "mona@gmail.com"
    assert first["username"] == "Mona"
    assert first["has_password"] is False
    # Google's id is what counts: the address may change.
    renamed = google.credential(email="new@gmail.com")
    assert me(client, post(client, "google", credential=renamed).json())["id"] == first["id"]
    assert login(client).status_code == 401


def test_google_picks_a_free_valid_username(client, google):
    names = []
    for i, name in enumerate(["منى", "منى", "Mona <3 Food!", "!", None]):
        credential = google.credential(f"user{i}", name=name)
        names.append(me(client, post(client, "google", credential=credential).json())["username"])
    assert names == ["منى", "منى 2", "Mona 3 Food", "user3", "user4"]


@pytest.mark.parametrize(
    "claims",
    [
        {"forged": True},
        {"aud": "someone-else.apps.googleusercontent.com"},
        {"iss": "https://evil.example"},
        {"exp": 1},
        {"email_verified": False},
    ],
)
def test_google_rejects_bad_credentials(client, google, claims):
    response = post(client, "google", credential=google.credential(**claims))
    assert response.status_code == 400
    assert post(client, "google", credential="not-a-token").status_code == 400


def test_google_is_off_without_a_client_id(client, google, monkeypatch):
    monkeypatch.setattr(get_settings(), "GOOGLE_CLIENT_ID", "")
    assert post(client, "google", credential=google.credential()).status_code == 503


def test_google_joins_a_confirmed_account_and_keeps_its_password(client, google, mona):
    tokens = post(client, "google", credential=google.credential()).json()
    assert me(client, tokens)["username"] == "mona"
    assert login(client).is_success


def test_google_joining_drops_a_password_set_by_someone_unconfirmed(client, google):
    old = post(client, "register", **MONA).json()
    tokens = post(client, "google", credential=google.credential()).json()
    assert me(client, tokens)["has_password"] is False
    assert login(client).status_code == 401
    assert "email" not in me(client, old)


def test_google_does_not_join_when_it_is_not_the_mail_provider(client, google, mailbox):
    """Google checked such an address once; it may have a new owner since."""
    account = {**MONA, "email": "mona@yahoo.com"}
    challenge = post(client, "register", **account).json()
    assert verify(client, challenge, mailbox.code()).is_success
    credential = google.credential(email="mona@yahoo.com")
    assert post(client, "google", credential=credential).status_code == 409
    workspace = google.credential(email="mona@yahoo.com", hd="yahoo.com")
    assert post(client, "google", credential=workspace).is_success


# ── Accounts without a password ──────────────────────────────────────
@pytest.fixture
def google_user(client, google):
    tokens = post(client, "google", credential=google.credential()).json()
    return {"Authorization": f"Bearer {tokens['access_token']}"}


def test_account_without_password_sets_one_with_a_code(client, mailbox, google_user):
    body = {"current_password": "", "new_password": "battery-staple"}
    assert post(client, "password", headers=google_user, **body).status_code == 400
    challenge = post(client, "code", email=MONA["email"], purpose="reset").json()
    assert verify(client, challenge, mailbox.code(), new_password="battery-staple").is_success
    assert login(client, "battery-staple").is_success


def test_account_without_password_is_deleted_by_typing_the_email(client, google_user):
    def delete(**body):
        return post(client, "delete-account", headers=google_user, **body).status_code

    assert delete() == 400
    assert delete(password="anything") == 400
    assert delete(email="other@gmail.com") == 400
    assert delete(email=" Mona@Gmail.com ") == 204


def test_typing_the_email_does_not_replace_a_password(client, user):
    body = {"email": "mona@example.com"}
    assert post(client, "delete-account", headers=user, **body).status_code == 400


def test_deleting_the_account_forgets_pending_codes(client, mailbox, mona):
    post(client, "code", email=MONA["email"], purpose="login")
    headers = {"Authorization": f"Bearer {mona['access_token']}"}
    assert post(client, "delete-account", headers=headers, password=MONA["password"]).is_success
    with engine.connect() as connection:
        assert connection.execute(EmailChallenge.__table__.select()).first() is None


def test_a_brevo_key_is_enough_to_send_codes(client, mailbox, monkeypatch):
    monkeypatch.setattr(get_settings(), "EMAIL_FROM", "")
    mailbox.senders.insert(0, {"id": 2, "name": "x", "email": "new@example.com", "active": False})
    assert client.get("/api/v1/auth/config").json()["email_codes"] is True
    assert "challenge_id" in post(client, "register", **MONA).json()
    assert mailbox.emails[-1]["sender"]["email"] == "owner@example.com"


def test_without_a_verified_sender_the_email_is_reported_as_unsent(client, mailbox, monkeypatch):
    monkeypatch.setattr(get_settings(), "EMAIL_FROM", "")
    monkeypatch.setattr(get_settings(), "BREVO_API_KEY", "key-without-senders")
    mailbox.senders.clear()
    assert post(client, "register", **MONA).status_code == 503
    assert mailbox.emails == []


# ── Sending through Gmail ────────────────────────────────────────────
@pytest.fixture
def gmail(mailbox, monkeypatch):
    monkeypatch.setattr(get_settings(), "BREVO_API_KEY", "")
    monkeypatch.setattr(get_settings(), "GMAIL_SCRIPT_URL", f"{mailbox.url}/gmail")
    return mailbox


def test_codes_can_be_sent_through_gmail(client, gmail):
    assert client.get(f"{AUTH}/config").json()["email_codes"] is True
    challenge = post(client, "register", **MONA).json()
    assert gmail.emails[-1]["to"] == [{"email": MONA["email"]}]
    assert gmail.emails[-1]["name"] == "CaloriX"
    assert gmail.code() in gmail.emails[-1]["html"]
    assert verify(client, challenge, gmail.code()).is_success


def test_gmail_script_error_page_is_reported(client, gmail, caplog):
    gmail.email_status = 500
    assert post(client, "register", **MONA).status_code == 503
    assert caplog.messages[-1].endswith("Script function not found: doPost")
