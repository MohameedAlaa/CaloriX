from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.session import get_db

router = APIRouter()


@router.get("/health")
def health_check():
    """Liveness: the process is up. Used by Render."""
    return {"status": "healthy", "service": "CaloriX"}


@router.get("/health/ready")
def readiness_check(db: Session = Depends(get_db)):
    """Readiness: the database answers, and whether AI is configured."""
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError:
        raise HTTPException(503, "Database unreachable") from None
    return {"status": "ready", "ai_configured": bool(get_settings().GEMINI_API_KEY)}
