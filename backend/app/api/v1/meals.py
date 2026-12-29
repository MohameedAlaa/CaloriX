from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_client_today, get_current_user
from app.database.session import get_db
from app.models.meal import Meal
from app.models.user import User
from app.schemas.meal import MealCreate, MealDayResponse, MealResponse, MealUpdate
from app.services.meal_service import MealService
from app.services.profile_service import ProfileService

router = APIRouter()


def get_own_meal(
    meal_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Meal:
    meal = MealService.get_meal(db, meal_id, current_user.id)
    if meal is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Meal not found")
    return meal


@router.post("", response_model=MealResponse, status_code=status.HTTP_201_CREATED)
def create_meal(
    payload: MealCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Log a new meal."""
    return MealService.create_meal(db, current_user.id, payload)


@router.get("", response_model=MealDayResponse)
def get_meals(
    target_date: date | None = None,
    today: date = Depends(get_client_today),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get the meals and totals of one day (today by default)."""
    day = target_date or today
    meals = MealService.get_meals_between(db, current_user.id, day, day)
    profile = ProfileService.get_by_user_id(db, current_user.id)
    return {"summary": MealService.summarize_day(day, meals, profile), "meals": meals}


@router.put("/{meal_id}", response_model=MealResponse)
def update_meal(
    payload: MealUpdate, meal: Meal = Depends(get_own_meal), db: Session = Depends(get_db)
):
    """Update an existing meal."""
    return MealService.update_meal(db, meal, payload)


@router.delete("/{meal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_meal(meal: Meal = Depends(get_own_meal), db: Session = Depends(get_db)):
    """Delete an existing meal."""
    MealService.delete_meal(db, meal)
