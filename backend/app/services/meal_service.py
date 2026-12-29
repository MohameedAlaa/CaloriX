from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.meal import Meal
from app.models.user_profile import UserProfile
from app.schemas.meal import DailySummary, MealCreate, MealUpdate


class MealService:
    """Service layer for meal tracking and daily summaries."""

    @staticmethod
    def create_meal(db: Session, user_id: int, payload: MealCreate) -> Meal:
        meal = Meal(user_id=user_id, **payload.model_dump())
        db.add(meal)
        db.commit()
        db.refresh(meal)
        return meal

    @staticmethod
    def get_meals_between(db: Session, user_id: int, start: date, end: date) -> list[Meal]:
        """Meals from start to end (inclusive), oldest first."""
        return list(
            db.scalars(
                select(Meal)
                .where(Meal.user_id == user_id, Meal.meal_date.between(start, end))
                .order_by(Meal.meal_date, Meal.id)
            )
        )

    @staticmethod
    def get_meal(db: Session, meal_id: int, user_id: int) -> Meal | None:
        return db.scalar(select(Meal).where(Meal.id == meal_id, Meal.user_id == user_id))

    @staticmethod
    def update_meal(db: Session, meal: Meal, payload: MealUpdate) -> Meal:
        for key, value in payload.model_dump(exclude_unset=True).items():
            setattr(meal, key, value)
        db.commit()
        db.refresh(meal)
        return meal

    @staticmethod
    def delete_meal(db: Session, meal: Meal) -> None:
        db.delete(meal)
        db.commit()

    @staticmethod
    def summarize_day(day: date, meals: list[Meal], profile: UserProfile | None) -> DailySummary:
        total_calories = sum(m.calories for m in meals)
        summary = DailySummary(
            date=day,
            total_calories=total_calories,
            total_protein=round(sum(m.protein for m in meals), 1),
            total_carbs=round(sum(m.carbs for m in meals), 1),
            total_fat=round(sum(m.fat for m in meals), 1),
        )
        if profile:
            summary.target_calories = profile.daily_calorie_target
            summary.target_protein = profile.protein_target_g
            summary.target_carbs = profile.carb_target_g
            summary.target_fat = profile.fat_target_g
            summary.remaining_calories = round(profile.daily_calorie_target - total_calories, 1)
        return summary
