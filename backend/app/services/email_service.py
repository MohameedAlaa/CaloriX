"""Sends email through Brevo's HTTPS API (Render's free plan blocks SMTP)."""

import json
import logging
import urllib.error
import urllib.request
from functools import lru_cache

from fastapi import HTTPException, status

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_SUBJECTS = {
    "signup": "Finish creating your CaloriX account",
    "verify": "Confirm your email address",
    "login": "Sign in to CaloriX",
    "reset": "Choose a new password",
}

_HTML = """\
<!doctype html>
<html lang="en"><body style="margin:0;padding:32px 16px;background:#f3f7f4;\
font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#14231b">
<table role="presentation" align="center" width="100%" style="max-width:440px;background:#fff;\
border-radius:16px;padding:32px"><tr><td>
<p style="margin:0 0 24px;font-size:20px;font-weight:700">\
Calori<span style="color:#16a34a">X</span></p>
<h1 style="margin:0 0 8px;font-size:20px">{title}</h1>
<p style="margin:0 0 20px;line-height:1.5">Enter this code in CaloriX:</p>
<p style="margin:0 0 20px;padding:16px;border-radius:12px;background:#eaf7ee;text-align:center;\
font-size:32px;font-weight:700;letter-spacing:8px">{code}</p>
<p style="margin:0;font-size:14px;line-height:1.5;color:#5b6f64">It works for {minutes} minutes. \
Never share it with anyone. If you didn't ask for it, you can ignore this email.</p>
</td></tr></table></body></html>
"""

_TEXT = """\
{title}

Enter this code in CaloriX: {code}

It works for {minutes} minutes. Never share it with anyone.
If you didn't ask for it, you can ignore this email.
"""


def _brevo(path: str, api_key: str, body: dict | None = None) -> dict:
    """Call Brevo: POST with a body, GET without."""
    request = urllib.request.Request(
        get_settings().BREVO_API_URL + path,
        data=json.dumps(body).encode() if body else None,
        headers={
            "api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
    )
    with urllib.request.urlopen(request, timeout=15) as response:
        return json.load(response)


@lru_cache(maxsize=1)
def _verified_sender(api_key: str) -> str:
    """The account's first verified sender. Failures are not cached."""
    for sender in _brevo("/senders", api_key).get("senders", []):
        if sender.get("active"):
            return sender["email"]
    raise LookupError("the account has no verified sender")


def send_code(email: str, purpose: str, code: str, minutes: int) -> None:
    """Email a code; 503 if the email service does not accept it."""
    settings = get_settings()
    values = {"title": _SUBJECTS[purpose], "code": code, "minutes": minutes}
    message = {
        "to": [{"email": email}],
        "subject": f"{code} is your {settings.APP_NAME} code",
        "htmlContent": _HTML.format(**values),
        "textContent": _TEXT.format(**values),
    }
    api_key = settings.BREVO_API_KEY
    try:
        sender = settings.EMAIL_FROM or _verified_sender(api_key)
        message["sender"] = {"name": settings.APP_NAME, "email": sender}
        _brevo("/smtp/email", api_key, message)
        return
    except urllib.error.HTTPError as error:
        # The body says why (unverified sender, unknown IP, quota), not the key.
        logger.error("Brevo refused an email: %s %s", error.code, error.read(500))
    except LookupError as error:
        logger.error("Brevo cannot send yet: %s", error)
    except OSError as error:
        logger.error("Brevo could not be reached: %s", error)
    raise HTTPException(
        status.HTTP_503_SERVICE_UNAVAILABLE,
        "The email could not be sent. Please try again in a few minutes.",
    )
