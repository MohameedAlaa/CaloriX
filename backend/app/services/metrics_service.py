from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.meal import Meal
from app.models.user_profile import UserProfile
from app.schemas.metrics import (
    DayPoint,
    Insight,
    MacroAverage,
    MetricsRange,
    MetricsResponse,
    RecentActivityItem,
)
from app.services.meal_service import MealService
from app.services.profile_service import ProfileService

RANGE_DAYS: dict[MetricsRange, int] = {"7D": 7, "30D": 30, "90D": 90}

# A day counts as "on target" within 10% of the calorie goal, in either
# direction: eating far too little is not success.
TARGET_TOLERANCE = 0.10


class MetricsService:
    @staticmethod
    def get_metrics(
        db: Session, user_id: int, range_key: MetricsRange, today: date
    ) -> MetricsResponse:
        days = RANGE_DAYS[range_key]
        start = today - timedelta(days=days - 1)
        meals = MealService.get_meals_between(db, user_id, start, today)
        profile = ProfileService.get_by_user_id(db, user_id)

        calories_by_day: dict[date, int] = {}
        for meal in meals:
            calories_by_day[meal.meal_date] = calories_by_day.get(meal.meal_date, 0) + meal.calories
        days_logged = len(calories_by_day)
        per_day = max(days_logged, 1)

        average_calories = round(sum(calories_by_day.values()) / per_day)
        target = profile.daily_calorie_target if profile else None
        days_on_target = (
            sum(
                abs(calories - target) <= target * TARGET_TOLERANCE
                for calories in calories_by_day.values()
            )
            if target
            else 0
        )

        macros = MetricsService._macros(meals, per_day, profile)
        streak = MetricsService._streak(db, user_id, today)
        recent = sorted(meals, key=lambda m: (m.meal_date, m.id), reverse=True)[:5]

        return MetricsResponse(
            days=days,
            days_logged=days_logged,
            meals_logged=len(meals),
            average_calories=average_calories,
            target_calories=round(target) if target else None,
            days_on_target=days_on_target,
            streak=streak,
            goal=profile.goal if profile else None,
            current_weight_kg=profile.weight_kg if profile else None,
            daily=[
                DayPoint(
                    date=day, calories=calories_by_day.get(day, 0), logged=day in calories_by_day
                )
                for day in (start + timedelta(days=i) for i in range(days))
            ],
            macros=macros,
            insights=MetricsService._insights(
                days, days_logged, days_on_target, average_calories, macros, profile
            ),
            recent_activity=[
                RecentActivityItem(
                    id=m.id, title=m.food_name, meal_date=m.meal_date, calories=m.calories
                )
                for m in recent
            ],
        )

    @staticmethod
    def _macros(meals: list[Meal], per_day: int, profile: UserProfile | None) -> list[MacroAverage]:
        # name, average grams per day, kcal per gram, target grams
        rows = [
            (
                "Protein",
                sum(m.protein for m in meals) / per_day,
                4,
                profile.protein_target_g if profile else None,
            ),
            (
                "Carbohydrates",
                sum(m.carbs for m in meals) / per_day,
                4,
                profile.carb_target_g if profile else None,
            ),
            (
                "Fat",
                sum(m.fat for m in meals) / per_day,
                9,
                profile.fat_target_g if profile else None,
            ),
        ]
        energy = sum(grams * kcal for _, grams, kcal, _ in rows)
        return [
            MacroAverage(
                name=name,
                grams=round(grams),
                percent=round(grams * kcal / energy * 100) if energy else 0,
                target_grams=round(goal) if goal is not None else None,
            )
            for name, grams, kcal, goal in rows
        ]

    @staticmethod
    def _streak(db: Session, user_id: int, today: date) -> int:
        """Consecutive logged days up to now.

        Today only extends the streak; not having logged breakfast yet must
        not reset it to zero.
        """
        logged = set(
            db.scalars(
                select(Meal.meal_date)
                .where(Meal.user_id == user_id, Meal.meal_date <= today)
                .distinct()
            )
        )
        day = today if today in logged else today - timedelta(days=1)
        streak = 0
        while day in logged:
            streak += 1
            day -= timedelta(days=1)
        return streak

    @staticmethod
    def _insights(
        days: int,
        days_logged: int,
        days_on_target: int,
        average_calories: int,
        macros: list[MacroAverage],
        profile: UserProfile | None,
    ) -> list[Insight]:
        if days_logged == 0:
            return []
        insights: list[Insight] = []

        if profile is None:
            insights.append(
                Insight(
                    title="Set your targets",
                    description="Complete your profile to compare these numbers with a goal.",
                    type="info",
                )
            )
        else:
            target = profile.daily_calorie_target
            difference = round(average_calories - target)
            if abs(difference) <= target * TARGET_TOLERANCE:
                insights.append(
                    Insight(
                        title="Calories on track",
                        description=f"You average {average_calories:,} kcal a day, close to your "
                        f"{round(target):,} kcal target ({days_on_target} of {days_logged} logged "
                        "days within 10%).",
                        type="success",
                    )
                )
            else:
                direction = "above" if difference > 0 else "below"
                insights.append(
                    Insight(
                        title=f"Calories {direction} target",
                        description=f"You average {abs(difference):,} kcal a day {direction} your "
                        f"{round(target):,} kcal target.",
                        type="warning",
                    )
                )

            protein = macros[0]
            if protein.target_grams:
                share = protein.grams / protein.target_grams
                if share >= 0.9:
                    insights.append(
                        Insight(
                            title="Protein goal met",
                            description=f"{protein.grams} g a day on average against a target of "
                            f"{protein.target_grams} g.",
                            type="success",
                        )
                    )
                else:
                    insights.append(
                        Insight(
                            title="Protein is low",
                            description=f"You are about {protein.target_grams - protein.grams} g a "
                            "day short of your protein target.",
                            type="warning",
                        )
                    )

        if days_logged < days / 2:
            insights.append(
                Insight(
                    title="Log more often",
                    description=f"Only {days_logged} of the last {days} days have meals, so these "
                    "averages may not be representative.",
                    type="info",
                )
            )
        return insights
