"""Sign in with Google: checks the ID token its button returns."""

import logging
import re
from functools import lru_cache

import jwt
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.user import User
from app.services.user_service import UserService

logger = logging.getLogger(__name__)

_ISSUERS = ["https://accounts.google.com", "accounts.google.com"]


@lru_cache
def _google_keys(url: str) -> jwt.PyJWKClient:
    return jwt.PyJWKClient(url, lifespan=3600, timeout=10)


def _verified_claims(credential: str) -> dict:
    settings = get_settings()
    try:
        key = _google_keys(settings.GOOGLE_JWKS_URL).get_signing_key_from_jwt(credential)
        claims = jwt.decode(
            credential,
            key.key,
            algorithms=["RS256"],
            audience=settings.GOOGLE_CLIENT_ID,
            issuer=_ISSUERS,
            leeway=30,
            options={"require": ["exp", "iat", "sub", "email"]},
        )
    except jwt.PyJWKClientConnectionError as error:
        logger.error("Google's signing keys could not be loaded: %s", error)
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "Google could not be reached. Please try again."
        ) from None
    except jwt.PyJWTError as error:
        logger.warning("Google credential rejected: %s", type(error).__name__)
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Google sign-in did not work. Please try again."
        ) from None
    if claims.get("email_verified") is not True:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Confirm your email address with Google first."
        )
    return claims


def _free_username(db: Session, name: str | None, email: str) -> str:
    candidates = [name or "", email.split("@")[0]]
    cleaned = [" ".join(re.sub(r"[^\w .\-]", "", c).split()).lstrip(" .-")[:90] for c in candidates]
    base = next((c for c in cleaned if len(c) >= 3), "member")
    username, number = base, 1
    while db.scalar(select(User.id).where(User.username == username)):
        number += 1
        username = f"{base} {number}"
    return username


def sign_in(db: Session, credential: str) -> User:
    """Return the Google user's account, creating or joining one if needed."""
    claims = _verified_claims(credential)
    google_id, email = claims["sub"], claims["email"].lower()

    user = db.scalar(select(User).where(User.google_id == google_id))
    if user is None:
        user = db.scalar(select(User).where(User.email == email))
        if user is None:
            return UserService.add_user(
                db,
                email=email,
                username=_free_username(db, claims.get("name"), email),
                google_id=google_id,
                email_verified=True,
            )
        # Google only vouches for who owns an address today if it hosts it.
        if not (email.endswith("@gmail.com") or claims.get("hd")):
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "This email already has a CaloriX account. Sign in to it with your email.",
            )
        UserService.require_active(user)
        UserService.confirm_owner(user)
        user.google_id = google_id
        db.commit()
    UserService.require_active(user)
    return user
