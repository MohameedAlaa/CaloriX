from datetime import UTC, date, datetime, timedelta

from fastapi import Depends, Header, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.rate_limit import RateLimiter
from app.core.security import user_from_token
from app.database.session import get_db
from app.models.user import User

bearer_scheme = HTTPBearer(auto_error=False)

ai_limiter = RateLimiter(
    limit=get_settings().AI_REQUESTS_PER_HOUR,
    window_seconds=3600,
    message="You have reached the hourly AI limit. Please try again later.",
)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Return the authenticated user, or raise 401."""
    user = user_from_token(db, credentials.credentials, "access") if credentials else None
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def get_ai_user(user: User = Depends(get_current_user)) -> User:
    """Authenticated user with AI quota left - every AI call costs money."""
    ai_limiter.hit(str(user.id))
    return user


def get_client_today(x_client_date: date | None = Header(default=None)) -> date:
    """The user's calendar day.

    The server runs in UTC, so just after midnight in Cairo its "today" is
    still yesterday. The client sends its local date; no time zone is more
    than a day away from UTC, so anything further off is ignored.
    """
    utc_today = datetime.now(UTC).date()
    if x_client_date and abs(x_client_date - utc_today) <= timedelta(days=1):
        return x_client_date
    return utc_today
