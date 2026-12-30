import hashlib
from datetime import UTC, datetime, timedelta
from typing import Literal

import bcrypt
import jwt
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.user import User

settings = get_settings()

TokenType = Literal["access", "refresh"]

# bcrypt only uses the first 72 bytes and recent versions reject longer input.
_BCRYPT_MAX_BYTES = 72


def hash_password(plain: str) -> str:
    """Return a bcrypt hash of the plain-text password."""
    return bcrypt.hashpw(plain.encode()[:_BCRYPT_MAX_BYTES], bcrypt.gensalt()).decode()


def verify_password(plain: str, hashed: str | None) -> bool:
    """Verify a plain-text password against its bcrypt hash."""
    if hashed is None:
        return False
    try:
        return bcrypt.checkpw(plain.encode()[:_BCRYPT_MAX_BYTES], hashed.encode())
    except ValueError:
        return False


def _password_mark(hashed_password: str | None) -> str:
    """Short fingerprint put in every token, so a new password ends old sessions."""
    return hashlib.sha256((hashed_password or "").encode()).hexdigest()[:16]


def _create_token(user: User, token_type: TokenType, lifetime: timedelta) -> str:
    now = datetime.now(UTC)
    claims = {
        "sub": str(user.id),
        "type": token_type,
        "pwd": _password_mark(user.hashed_password),
        "iat": now,
        "exp": now + lifetime,
    }
    return jwt.encode(claims, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_access_token(user: User) -> str:
    return _create_token(user, "access", timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))


def create_refresh_token(user: User) -> str:
    return _create_token(user, "refresh", timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS))


def user_from_token(db: Session, token: str, expected_type: TokenType) -> User | None:
    """Return the active user a valid token of the expected type belongs to.

    Checking the type matters: otherwise a week-long refresh token would work
    as an access token.
    """
    try:
        claims = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
            options={"require": ["exp", "sub", "pwd"]},
        )
        user = db.get(User, int(claims["sub"])) if claims.get("type") == expected_type else None
    except (jwt.InvalidTokenError, ValueError):
        return None
    if user is None or not user.is_active:
        return None
    return user if claims["pwd"] == _password_mark(user.hashed_password) else None
