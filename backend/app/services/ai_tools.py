"""Actions the AI coach can take on the user's own data."""

import logging
from datetime import date

from google.genai import types
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.schemas.meal import MEAL_TYPES, MealCreate
from app.services.meal_service import MealService
from app.services.profile_service import ProfileService

logger = logging.getLogger(__name__)

TOOLS = types.Tool(
    function_declarations=[
        types.FunctionDeclaration(
            name="add_meal",
            description=(
                "Log food the user says they ate. Estimate calories and macros for the stated "
                "portion if the user did not give them."
            ),
            parameters_json_schema={
                "type": "object",
                "properties": {
                    "food_name": {"type": "string", "description": "Name including the portion"},
                    "meal_type": {"type": "string", "enum": list(MEAL_TYPES)},
                    "calories": {"type": "integer", "description": "Total kcal"},
                    "protein": {"type": "number", "description": "Total protein in grams"},
                    "carbs": {"type": "number", "description": "Total carbohydrates in grams"},
                    "fat": {"type": "number", "description": "Total fat in grams"},
                    "meal_date": {
                        "type": "string",
                        "description": "YYYY-MM-DD. Omit for today.",
                    },
                },
                "required": ["food_name", "meal_type", "calories", "protein", "carbs", "fat"],
            },
        ),
        types.FunctionDeclaration(
            name="delete_meal",
            description="Delete one logged meal, by the id shown in meals_last_7_days.",
            parameters_json_schema={
                "type": "object",
                "properties": {"meal_id": {"type": "integer"}},
                "required": ["meal_id"],
            },
        ),
        types.FunctionDeclaration(
            name="update_weight",
            description="Save the user's current body weight and recalculate their targets.",
            parameters_json_schema={
                "type": "object",
                "properties": {"weight_kg": {"type": "number"}},
                "required": ["weight_kg"],
            },
        ),
    ]
)


def run_tool(db: Session, user_id: int, name: str, args: dict, today: date) -> tuple[bool, str]:
    """Run one tool call. Returns (changed_data, message for the model)."""
    try:
        if name == "add_meal":
            payload = MealCreate.model_validate(
                {**args, "meal_date": args.get("meal_date") or today}
            )
            meal = MealService.create_meal(db, user_id, payload)
            return True, (
                f"Logged {meal.food_name} as {meal.meal_type} on {meal.meal_date} "
                f"({meal.calories} kcal, id {meal.id})."
            )

        if name == "delete_meal":
            meal = MealService.get_meal(db, int(args["meal_id"]), user_id)
            if meal is None:
                return False, "No meal with that id exists."
            food_name = meal.food_name
            MealService.delete_meal(db, meal)
            return True, f"Deleted {food_name}."

        if name == "update_weight":
            profile = ProfileService.update_weight(db, user_id, float(args["weight_kg"]))
            if profile is None:
                return False, "The user has no profile yet; ask them to fill in the Profile page."
            return True, (
                f"Weight set to {profile.weight_kg} kg. "
                f"New daily target: {round(profile.daily_calorie_target)} kcal."
            )
    except (ValidationError, KeyError, TypeError, ValueError) as exc:
        db.rollback()
        logger.info("Rejected AI tool call %s(%s): %s", name, args, exc)
        return False, "Those values are not valid, nothing was changed."
    return False, f"Unknown tool {name}."
