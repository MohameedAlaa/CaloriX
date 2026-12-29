from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.core.rate_limit import RateLimiter
from app.database.session import get_db
from app.models.user import User
from app.schemas.user import (
    AccountDeletion,
    PasswordChange,
    RefreshRequest,
    Token,
    UserCreate,
    UserLogin,
    UserResponse,
)
from app.services.user_service import UserService

router = APIRouter()

ip_limiter = RateLimiter(30, 60, "Too many attempts. Please wait a minute and try again.")
failed_login_limiter = RateLimiter(
    10, 300, "Too many wrong passwords. Please try again in a few minutes."
)


def limit_by_ip(request: Request) -> None:
    ip_limiter.hit(request.client.host if request.client else "unknown")


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(limit_by_ip)],
)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    """Create a new user account."""
    return UserService.create_user(db, payload)


@router.post("/login", response_model=Token, dependencies=[Depends(limit_by_ip)])
def login(payload: UserLogin, db: Session = Depends(get_db)):
    """Validate credentials and return access and refresh tokens."""
    failed_login_limiter.check(payload.email)
    try:
        user = UserService.authenticate(db, payload.email, payload.password)
    except HTTPException:
        failed_login_limiter.record(payload.email)
        raise
    return UserService.create_tokens(user)


@router.post("/refresh", response_model=Token, dependencies=[Depends(limit_by_ip)])
def refresh(payload: RefreshRequest, db: Session = Depends(get_db)):
    """Exchange a refresh token for a new token pair."""
    return UserService.refresh_tokens(db, payload.refresh_token)


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Return the currently authenticated user."""
    return current_user


def confirm_password(user: User, password: str) -> None:
    """Check the current password, counting wrong ones like failed sign-ins."""
    failed_login_limiter.check(user.email)
    try:
        UserService.require_password(user, password)
    except HTTPException:
        failed_login_limiter.record(user.email)
        raise


@router.post("/password", response_model=Token)
def change_password(
    payload: PasswordChange,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Change the password. Older tokens stop working; new ones are returned."""
    confirm_password(current_user, payload.current_password)
    return UserService.change_password(db, current_user, payload.new_password)


@router.post("/delete-account", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(
    payload: AccountDeletion,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Permanently delete the account and everything in it."""
    confirm_password(current_user, payload.password)
    UserService.delete_user(db, current_user)
