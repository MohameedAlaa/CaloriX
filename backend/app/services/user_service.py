from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    user_from_token,
    verify_password,
)
from app.models.user import User
from app.schemas.user import Token, UserCreate

# Verified when the email is unknown, so response time does not reveal which
# addresses have an account.
_DUMMY_HASH = hash_password("not-a-real-password")


class UserService:
    """Encapsulates all user-related business logic."""

    @staticmethod
    def create_user(db: Session, payload: UserCreate) -> User:
        """Register a new user; 409 if the email or username is taken."""
        if db.scalar(select(User.id).where(User.email == payload.email)):
            raise HTTPException(status.HTTP_409_CONFLICT, "A user with this email already exists.")
        if db.scalar(select(User.id).where(User.username == payload.username)):
            raise HTTPException(
                status.HTTP_409_CONFLICT, "A user with this username already exists."
            )

        user = User(
            email=payload.email,
            username=payload.username,
            hashed_password=hash_password(payload.password),
        )
        db.add(user)
        try:
            db.commit()
        except IntegrityError:  # lost a race with an identical registration
            db.rollback()
            raise HTTPException(status.HTTP_409_CONFLICT, "User already exists.") from None
        db.refresh(user)
        return user

    @staticmethod
    def authenticate(db: Session, email: str, password: str) -> User:
        """Return the user for valid credentials; 401 otherwise."""
        user = db.scalar(select(User).where(User.email == email))
        password_ok = verify_password(password, user.hashed_password if user else _DUMMY_HASH)
        if user is None or not password_ok:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password.")
        if not user.is_active:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Account is deactivated.")
        return user

    @staticmethod
    def create_tokens(user: User) -> Token:
        return Token(
            access_token=create_access_token(user),
            refresh_token=create_refresh_token(user),
        )

    @staticmethod
    def refresh_tokens(db: Session, refresh_token: str) -> Token:
        """Exchange a valid refresh token for a new token pair."""
        user = user_from_token(db, refresh_token, "refresh")
        if user is None:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Session expired. Please sign in.")
        return UserService.create_tokens(user)

    @staticmethod
    def require_password(user: User, password: str) -> None:
        """Confirm a sensitive change. 400, because 401 would end the session."""
        if not verify_password(password, user.hashed_password):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Your current password is incorrect.")

    @staticmethod
    def change_password(db: Session, user: User, new_password: str) -> Token:
        """Set a new password, which signs out every other device."""
        user.hashed_password = hash_password(new_password)
        db.commit()
        return UserService.create_tokens(user)

    @staticmethod
    def delete_user(db: Session, user: User) -> None:
        """Delete the account with its profile, meals and chats."""
        db.delete(user)
        db.commit()
