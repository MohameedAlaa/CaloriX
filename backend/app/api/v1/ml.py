from fastapi import APIRouter, Depends, Query

from app.auth.dependencies import get_current_user
from app.schemas.ml import (
    FoodInput,
    FoodSearchResponse,
    PredictionResponse,
    SimilarFoodResponse,
    SimilarFoodsRequest,
)
from app.services.ml_service import MLService, get_ml_service

router = APIRouter(dependencies=[Depends(get_current_user)])


@router.get("/foods", response_model=FoodSearchResponse)
def search_foods(
    q: str = Query(min_length=2, max_length=100, description="Food name"),
    limit: int = Query(10, ge=1, le=50),
    ml: MLService = Depends(get_ml_service),
):
    """Search the USDA table. Nutrients are per 100 g."""
    return {"results": ml.search_foods(q, limit)}


@router.post("/predict", response_model=PredictionResponse)
def predict_food_group(payload: FoodInput, ml: MLService = Depends(get_ml_service)):
    """Predict the food group of a food typed in by hand."""
    group, confidence = ml.predict_group(
        payload.food_name, payload.protein_g, payload.carbs_g, payload.fat_g
    )
    return {"predicted_category": group, "confidence": round(confidence, 4)}


@router.post("/similar-foods", response_model=SimilarFoodResponse)
def similar_foods(payload: SimilarFoodsRequest, ml: MLService = Depends(get_ml_service)):
    """Find foods with a similar name and nutrition profile."""
    return {"results": ml.similar_foods(**payload.model_dump())}
