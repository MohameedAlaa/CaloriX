from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

MealType = Literal["Breakfast", "Lunch", "Dinner", "Snack"]
MEAL_TYPES: tuple[str, ...] = ("Breakfast", "Lunch", "Dinner", "Snack")

FoodName = Annotated[str, Field(min_length=1, max_length=255)]
Calories = Annotated[int, Field(ge=0, le=20_000)]
PortionGrams = Annotated[float, Field(gt=0, le=10_000, allow_inf_nan=False)]
Grams = Annotated[float, Field(ge=0, le=5_000, allow_inf_nan=False)]


class MealBase(BaseModel):
    """Base fields for a meal entry (totals for the portion eaten)."""

    model_config = ConfigDict(str_strip_whitespace=True)

    food_name: FoodName
    calories: Calories
    protein: Grams = 0.0
    carbs: Grams = 0.0
    fat: Grams = 0.0
    portion_g: PortionGrams | None = None
    meal_type: MealType
    meal_date: date
    food_category: str | None = Field(None, max_length=100)
    is_ai_predicted: bool = False


class MealCreate(MealBase):
    """Schema for creating a new meal entry."""


class MealUpdate(BaseModel):
    """Schema for updating a meal; omitted fields keep their value."""

    model_config = ConfigDict(str_strip_whitespace=True)

    food_name: FoodName | None = None
    calories: Calories | None = None
    protein: Grams | None = None
    carbs: Grams | None = None
    fat: Grams | None = None
    portion_g: PortionGrams | None = None
    meal_type: MealType | None = None
    meal_date: date | None = None
    food_category: str | None = Field(None, max_length=100)
    is_ai_predicted: bool | None = None

    @model_validator(mode="after")
    def _no_explicit_nulls(self):
        """Only the nullable columns may be cleared."""
        for field in self.model_fields_set - {"food_category", "portion_g"}:
            if getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class MealResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    food_name: str
    calories: int
    protein: float
    carbs: float
    fat: float
    portion_g: float | None
    meal_type: str
    meal_date: date
    food_category: str | None
    is_ai_predicted: bool


class DailySummary(BaseModel):
    """Totals for one day, with targets once the profile is set up."""

    date: date
    total_calories: int
    total_protein: float
    total_carbs: float
    total_fat: float
    target_calories: float | None = None
    target_protein: float | None = None
    target_carbs: float | None = None
    target_fat: float | None = None
    remaining_calories: float | None = None


class MealDayResponse(BaseModel):
    summary: DailySummary
    meals: list[MealResponse]
