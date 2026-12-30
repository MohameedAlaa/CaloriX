"""Sends email over HTTPS (Render's free plan blocks SMTP), through Gmail or Brevo."""

import json
import logging
import re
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


def _readable(answer: bytes) -> str:
    """The start of an error answer as plain text; Google's are whole HTML pages."""
    text = answer.decode(errors="replace")
    text = re.sub(r"(?is)<(script|style)\b.*?</\1>|<[^>]+>", " ", text)
    return " ".join(text.split())[:300]


def _request(url: str, body: dict | None = None, **headers: str) -> dict:
    """POST a JSON body, or GET without one, and read the JSON answer."""
    request = urllib.request.Request(
        url,
        data=json.dumps(body).encode() if body else None,
        headers={"Content-Type": "application/json", "Accept": "application/json", **headers},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        answer = response.read()
    try:
        return json.loads(answer)
    except ValueError:
        raise ValueError(f"unexpected answer: {_readable(answer)}") from None


def _send_with_gmail(to: str, subject: str, html: str, text: str) -> None:
    settings = get_settings()
    # A script that fails answers 200 with an HTML page, which is not JSON.
    _request(
        settings.GMAIL_SCRIPT_URL,
        {"to": to, "subject": subject, "html": html, "text": text, "name": settings.APP_NAME},
    )


@lru_cache(maxsize=1)
def _brevo_sender(api_key: str) -> str:
    """The account's first verified sender. Failures are not cached."""
    answer = _request(f"{get_settings().BREVO_API_URL}/senders", **{"api-key": api_key})
    for sender in answer.get("senders", []):
        if sender.get("active"):
            return sender["email"]
    raise ValueError("the Brevo account has no verified sender")


def _send_with_brevo(to: str, subject: str, html: str, text: str) -> None:
    settings = get_settings()
    api_key = settings.BREVO_API_KEY
    sender = settings.EMAIL_FROM or _brevo_sender(api_key)
    message = {
        "sender": {"name": settings.APP_NAME, "email": sender},
        "to": [{"email": to}],
        "subject": subject,
        "htmlContent": html,
        "textContent": text,
    }
    _request(f"{settings.BREVO_API_URL}/smtp/email", message, **{"api-key": api_key})


def send_code(email: str, purpose: str, code: str, minutes: int) -> None:
    """Email a code; 503 if the email service does not accept it."""
    settings = get_settings()
    values = {"title": _SUBJECTS[purpose], "code": code, "minutes": minutes}
    name, send = (
        ("Gmail script", _send_with_gmail)
        if settings.GMAIL_SCRIPT_URL
        else ("Brevo", _send_with_brevo)
    )
    try:
        send(
            email,
            f"{code} is your {settings.APP_NAME} code",
            _HTML.format(**values),
            _TEXT.format(**values),
        )
        return
    except urllib.error.HTTPError as error:
        # The body says why (unverified sender, unknown IP, quota), not the key.
        logger.error("%s refused an email: %s %s", name, error.code, _readable(error.read()))
    except (OSError, ValueError) as error:  # unreachable, or not the answer expected
        logger.error("%s could not send an email: %s", name, error)
    raise HTTPException(
        status.HTTP_503_SERVICE_UNAVAILABLE,
        "The email could not be sent. Please try again in a few minutes.",
    )
