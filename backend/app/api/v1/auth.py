from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.core.config import get_settings
from app.core.rate_limit import RateLimiter
from app.database.session import get_db
from app.models.user import User
from app.schemas.user import (
    AccountDeletion,
    AuthConfig,
    Challenge,
    CodeRequest,
    CodeResend,
    CodeVerify,
    GoogleCredential,
    PasswordChange,
    RefreshRequest,
    Token,
    UserCreate,
    UserLogin,
    UserResponse,
)
from app.services import google_service
from app.services.code_service import CodeService
from app.services.user_service import UserService

router = APIRouter()

ip_limiter = RateLimiter(30, 60, "Too many attempts. Please wait a minute and try again.")
failed_login_limiter = RateLimiter(
    10, 300, "Too many wrong passwords. Please try again in a few minutes."
)
# Keeps strangers from filling someone's inbox or guessing code after code.
email_limiter = RateLimiter(
    5, 3600, "Too many codes were sent to this address. Please try again later."
)


def require_email_configured() -> None:
    if not get_settings().email_configured:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "Email codes are not set up on this server."
        )


def limit_by_ip(request: Request) -> None:
    ip_limiter.hit(request.client.host if request.client else "unknown")


@router.get("/config", response_model=AuthConfig)
def auth_config():
    """Which ways to sign in are set up, for the sign-in pages."""
    settings = get_settings()
    return AuthConfig(
        google_client_id=settings.GOOGLE_CLIENT_ID or None, email_codes=settings.email_configured
    )


@router.post(
    "/register",
    response_model=Challenge | Token,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(limit_by_ip)],
)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    """Email a code that creates the account. Without email, create it right away."""
    if not get_settings().email_configured:
        return UserService.create_tokens(UserService.create_user(db, payload))
    UserService.require_available(db, payload.email, payload.username)
    email_limiter.hit(payload.email)
    return CodeService.start(db, payload.email, "signup", payload)


@router.post("/login", response_model=Challenge | Token, dependencies=[Depends(limit_by_ip)])
def login(payload: UserLogin, db: Session = Depends(get_db)):
    """Validate credentials and return tokens, or a code if the email is unconfirmed."""
    failed_login_limiter.check(payload.email)
    try:
        user = UserService.authenticate(db, payload.email, payload.password)
    except HTTPException:
        failed_login_limiter.record(payload.email)
        raise
    if get_settings().email_configured and not user.email_verified:
        email_limiter.hit(user.email)
        return CodeService.start(db, user.email, "verify")
    return UserService.create_tokens(user)


@router.post("/google", response_model=Token, dependencies=[Depends(limit_by_ip)])
def google(payload: GoogleCredential, db: Session = Depends(get_db)):
    """Sign in, or sign up, with the credential from Google's button."""
    if not get_settings().GOOGLE_CLIENT_ID:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "Google sign-in is not set up on this server."
        )
    return UserService.create_tokens(google_service.sign_in(db, payload.credential))


@router.post(
    "/code",
    response_model=Challenge,
    dependencies=[Depends(limit_by_ip), Depends(require_email_configured)],
)
def request_code(payload: CodeRequest, db: Session = Depends(get_db)):
    """Email a code to sign in without a password, or to choose a new one."""
    email_limiter.hit(payload.email)
    return CodeService.start(db, payload.email, payload.purpose)


@router.post(
    "/code/resend",
    response_model=Challenge,
    dependencies=[Depends(limit_by_ip), Depends(require_email_configured)],
)
def resend_code(payload: CodeResend, db: Session = Depends(get_db)):
    """Email a new code for the same attempt. The previous one stops working."""
    return CodeService.resend(db, payload.challenge_id, limit=email_limiter.hit)


@router.post("/code/verify", response_model=Token, dependencies=[Depends(limit_by_ip)])
def verify_code(payload: CodeVerify, db: Session = Depends(get_db)):
    """Finish what the code was sent for and sign in."""
    user = CodeService.verify(db, payload.challenge_id, payload.code, payload.new_password)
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
    if current_user.has_password:
        confirm_password(current_user, payload.password)
    elif payload.email.strip().lower() != current_user.email:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Type your email address exactly to delete the account."
        )
    UserService.delete_user(db, current_user)
