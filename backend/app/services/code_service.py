"""Six-digit codes sent by email: confirm an address, sign in, reset a password."""

import hashlib
import hmac
import secrets
from datetime import UTC, datetime, timedelta
from typing import Literal

from fastapi import HTTPException, status
from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.models.email_challenge import EmailChallenge
from app.models.user import User
from app.schemas.user import Challenge, UserCreate
from app.services import email_service
from app.services.user_service import UserService

Purpose = Literal["signup", "verify", "login", "reset"]

CODE_MINUTES = 10
MAX_ATTEMPTS = 5


def _hash_code(challenge_id: str, code: str) -> str:
    key = get_settings().SECRET_KEY.encode()
    return hmac.new(key, f"{challenge_id}:{code}".encode(), hashlib.sha256).hexdigest()


def _wrong_code() -> HTTPException:
    return HTTPException(
        status.HTTP_400_BAD_REQUEST,
        "That code is wrong or no longer valid. Check the latest email or send a new code.",
    )


def _find_user(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == email))


class CodeService:
    @staticmethod
    def start(
        db: Session, email: str, purpose: Purpose, sign_up: UserCreate | None = None
    ) -> Challenge:
        """Email a code. The answer is the same if the address has no account."""
        db.execute(delete(EmailChallenge).where(EmailChallenge.expires_at < datetime.now(UTC)))
        challenge = EmailChallenge(
            id=secrets.token_urlsafe(32),
            email=email,
            purpose=purpose,
            username=sign_up.username if sign_up else None,
            hashed_password=hash_password(sign_up.password) if sign_up else None,
        )
        db.add(challenge)
        return CodeService._send(db, challenge)

    @staticmethod
    def resend(db: Session, challenge_id: str, limit) -> Challenge:
        """Replace the code of an unfinished attempt. `limit(email)` may refuse."""
        challenge = db.get(EmailChallenge, challenge_id)
        if challenge is None:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "This took too long. Start again.")
        limit(challenge.email)
        return CodeService._send(db, challenge)

    @staticmethod
    def _send(db: Session, challenge: EmailChallenge) -> Challenge:
        code = f"{secrets.randbelow(1_000_000):06d}"
        challenge_id, email, purpose = challenge.id, challenge.email, challenge.purpose
        deliverable = purpose == "signup" or _find_user(db, email) is not None
        challenge.code_hash = _hash_code(challenge_id, code) if deliverable else ""
        challenge.attempts = 0
        challenge.expires_at = datetime.now(UTC) + timedelta(minutes=CODE_MINUTES)
        db.commit()  # also frees the connection while the email is sent
        if deliverable:
            email_service.send_code(email, purpose, code, CODE_MINUTES)
        return Challenge(challenge_id=challenge_id, email=email, expires_in=CODE_MINUTES * 60)

    @staticmethod
    def verify(db: Session, challenge_id: str, code: str, new_password: str | None) -> User:
        """Do what the code was sent for and return the account to sign in to."""
        # Counted in the database first, so parallel guesses cannot exceed the limit.
        challenge = db.scalar(
            update(EmailChallenge)
            .where(
                EmailChallenge.id == challenge_id,
                EmailChallenge.attempts < MAX_ATTEMPTS,
                EmailChallenge.expires_at > datetime.now(UTC),
            )
            .values(attempts=EmailChallenge.attempts + 1)
            .returning(EmailChallenge)
        )
        db.commit()
        if challenge is None or not hmac.compare_digest(
            challenge.code_hash, _hash_code(challenge_id, code)
        ):
            raise _wrong_code()
        if challenge.purpose == "reset" and new_password is None:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Choose a new password.")

        email, purpose = challenge.email, challenge.purpose
        username, hashed_password = challenge.username, challenge.hashed_password
        # Of two requests with the same code, only one deletes the row.
        used = db.execute(delete(EmailChallenge).where(EmailChallenge.id == challenge_id))
        if used.rowcount != 1:
            raise _wrong_code()

        if purpose == "signup":
            return UserService.add_user(
                db,
                email=email,
                username=username,
                hashed_password=hashed_password,
                email_verified=True,
            )

        user = _find_user(db, email)
        if user is None:
            raise _wrong_code()
        UserService.require_active(user)
        if purpose == "reset":
            user.hashed_password = hash_password(new_password)
            user.email_verified = True
        elif purpose == "verify":  # started with the right password
            user.email_verified = True
        else:
            UserService.confirm_owner(user)
        db.commit()
        return user
