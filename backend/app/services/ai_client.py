"""Thin wrapper around the Gemini SDK: one client, model fallback, clean errors."""

import logging
from functools import lru_cache

import httpx2
from google import genai
from google.genai import errors, types

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class AIError(Exception):
    """An AI request failed. The message is safe to show to users."""

    status_code = 502


class AIUnavailableError(AIError):
    status_code = 503


@lru_cache(maxsize=1)
def _client() -> genai.Client:
    settings = get_settings()
    if not settings.GEMINI_API_KEY:
        raise AIUnavailableError("AI features are not configured on this server.")
    return genai.Client(
        api_key=settings.GEMINI_API_KEY,
        http_options=types.HttpOptions(timeout=settings.GEMINI_TIMEOUT_SECONDS * 1000),
    )


def generate(contents, config: types.GenerateContentConfig) -> types.GenerateContentResponse:
    """Call Gemini, moving to the next configured model when one cannot serve.

    Google retires model names regularly (404), and quota (429), overload (503)
    and slowness (504) are per model, so all are worth another try elsewhere.
    """
    client = _client()
    codes = set()
    for model in get_settings().GEMINI_MODELS:
        try:
            return client.models.generate_content(model=model, contents=contents, config=config)
        except errors.APIError as exc:
            # Google answers a wrong or expired key with 400, not 401.
            codes.add(401 if "API_KEY_INVALID" in str(exc.details) else exc.code)
            logger.warning("Gemini model %s failed: %s %s", model, exc.code, exc.message)
            if exc.code not in (404, 429, 500, 503, 504):
                break
        except httpx2.HTTPError as exc:
            codes.add(504)
            logger.warning("Gemini model %s unreachable: %r", model, exc)

    if codes & {401, 403}:
        raise AIUnavailableError("The AI service rejected this server's API key.")
    if 503 in codes:
        raise AIUnavailableError("The AI service is busy right now. Please try again in a minute.")
    if 429 in codes:
        raise AIUnavailableError("The AI service is over its quota. Please try again later.")
    if 504 in codes:
        raise AIError("The AI service did not respond in time. Please try again.")
    raise AIError("The AI service could not process this request. Please try again.")
