"""AI assistant request and response schemas."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

from app.schemas.meal import MealType

ShortText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
MealCategory = Literal["Breakfast", "Lunch", "Dinner", "Snack", "Dessert", "Beverage", "Other"]


class MealSuggestionRequest(BaseModel):
    ingredients: list[ShortText] = Field(..., min_length=1, max_length=30)
    meal_type: MealType | None = None
    dietary_preferences: list[ShortText] | None = Field(None, max_length=10)
    max_calories: int | None = Field(None, ge=50, le=3000)


class MealSuggestion(BaseModel):
    name: str
    description: str
    ingredients_used: list[str]
    additional_ingredients: list[str]
    estimated_calories: int
    estimated_protein_g: float
    estimated_carbs_g: float
    estimated_fat_g: float
    meal_type: MealType
    prep_time_minutes: int | None
    cook_time_minutes: int | None
    instructions: list[str]
    macro_fit_score: int


class MealSuggestionsResponse(BaseModel):
    suggestions: list[MealSuggestion]
    remaining_calories: float | None = None
    remaining_protein_g: float | None = None
    remaining_carbs_g: float | None = None
    remaining_fat_g: float | None = None


class ImageAnalysis(BaseModel):
    is_food: bool
    dish_name: str
    detected_food_items: list[str]
    detected_ingredients: list[str]
    estimated_calories: int
    estimated_protein_g: float
    estimated_carbs_g: float
    estimated_fat_g: float
    predicted_meal_category: MealCategory
    confidence_score: float
    serving_size_estimate: str | None
    notes: str | None
