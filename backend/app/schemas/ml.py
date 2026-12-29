from pydantic import BaseModel, Field


class FoodInput(BaseModel):
    """A food as entered by the user. Nutrients are totals for `weight_g`."""

    food_name: str = Field("", max_length=255)
    calories: float = Field(0, ge=0, le=20_000, allow_inf_nan=False)
    protein_g: float = Field(0, ge=0, le=5_000, allow_inf_nan=False)
    carbs_g: float = Field(0, ge=0, le=5_000, allow_inf_nan=False)
    fat_g: float = Field(0, ge=0, le=5_000, allow_inf_nan=False)
    weight_g: float | None = Field(None, gt=0, le=10_000, description="Portion weight if known")


class PredictionResponse(BaseModel):
    predicted_category: str | None = Field(None, description="Null when the model is unsure")
    confidence: float


class SimilarFoodsRequest(FoodInput):
    food_id: int | None = Field(None, description="Set when the food came from the search")
    top_k: int = Field(5, ge=1, le=20)


class FoodItem(BaseModel):
    """A food from the USDA table. Nutrients are per 100 g, energy in kcal."""

    food_id: int
    food_name: str
    category: str
    calories: float
    protein_g: float
    carbs_g: float
    fat_g: float
    fiber_g: float
    sugar_g: float
    sodium_mg: float
    serving_size_g: float = Field(description="Typical portion weight")


class SimilarFoodItem(FoodItem):
    similarity: float


class FoodSearchResponse(BaseModel):
    results: list[FoodItem]


class SimilarFoodResponse(BaseModel):
    results: list[SimilarFoodItem]
