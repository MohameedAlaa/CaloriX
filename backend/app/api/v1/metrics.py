from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth.dependencies import get_client_today, get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.metrics import MetricsRange, MetricsResponse
from app.services.metrics_service import MetricsService

router = APIRouter()


@router.get("", response_model=MetricsResponse)
def get_metrics(
    range: MetricsRange = "7D",
    today: date = Depends(get_client_today),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Nutrition trends for the last 7, 30 or 90 days."""
    return MetricsService.get_metrics(db, current_user.id, range, today)
