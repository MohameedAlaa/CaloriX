from datetime import date
from typing import Literal

from pydantic import BaseModel

MetricsRange = Literal["7D", "30D", "90D"]


class DayPoint(BaseModel):
    date: date
    calories: int
    logged: bool


class MacroAverage(BaseModel):
    name: str
    grams: int
    percent: int  # share of energy
    target_grams: int | None = None


class Insight(BaseModel):
    title: str
    description: str
    type: Literal["success", "info", "warning"]


class RecentActivityItem(BaseModel):
    id: int
    title: str
    meal_date: date
    calories: int


class MetricsResponse(BaseModel):
    """Averages are over logged days only, so gaps do not drag them down."""

    days: int
    days_logged: int
    meals_logged: int
    average_calories: int
    target_calories: int | None
    days_on_target: int
    streak: int
    goal: str | None
    current_weight_kg: float | None
    daily: list[DayPoint]
    macros: list[MacroAverage]
    insights: list[Insight]
    recent_activity: list[RecentActivityItem]
