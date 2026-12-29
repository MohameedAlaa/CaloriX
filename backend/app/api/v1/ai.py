"""AI assistant routes."""

from datetime import date

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_ai_user, get_client_today
from app.database.session import get_db
from app.models.user import User
from app.schemas.ai import ImageAnalysis, MealSuggestionRequest, MealSuggestionsResponse
from app.schemas.meal import MealType
from app.services import ai_service

router = APIRouter()

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"}
MAX_IMAGE_BYTES = 10 * 1024 * 1024


@router.post("/suggest-meals", response_model=MealSuggestionsResponse)
def suggest_meals(
    payload: MealSuggestionRequest,
    current_user: User = Depends(get_ai_user),
    today: date = Depends(get_client_today),
    db: Session = Depends(get_db),
):
    """Suggest meals from available ingredients that fit today's remaining macros."""
    return ai_service.suggest_meals(db, current_user.id, payload, today)


@router.post("/analyze-image", response_model=ImageAnalysis, dependencies=[Depends(get_ai_user)])
def analyze_image(
    file: UploadFile = File(description="Food photo (JPEG, PNG, WebP, HEIC), max 10 MB"),
    meal_type: MealType | None = Form(None),
    db: Session = Depends(get_db),
):
    """Detect the food in a photo and estimate its nutrition."""
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "Please upload a JPEG, PNG, WebP or HEIC image."
        )
    image = file.file.read(MAX_IMAGE_BYTES + 1)
    if not image:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The uploaded file is empty.")
    if len(image) > MAX_IMAGE_BYTES:
        raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE, "Images must be under 10 MB.")
    db.commit()  # give the pooled connection back while waiting for the model
    return ai_service.analyze_image(image, file.content_type, meal_type)
