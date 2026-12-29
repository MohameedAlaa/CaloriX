import { useState } from "react";
import { Plus } from "lucide-react";
import mealService from "../../services/mealService";
import { today } from "../../lib/date";
import { errorMessage } from "../../lib/errors";
import { MEAL_TYPES, mealTypeForNow } from "../../lib/nutrition";
import Notice from "../ui/Notice";
import Spinner from "../ui/Spinner";
import { useToast } from "../ui/Toast";

/** Log an AI estimate as one of today's meals. */
export default function AddMealButton({ name, estimate, suggestedType }) {
  const toast = useToast();
  const [mealType, setMealType] = useState(MEAL_TYPES.includes(suggestedType) ? suggestedType : mealTypeForNow());
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  const handleAdd = async () => {
    setAdding(true);
    setError("");
    try {
      await mealService.addMeal({
        food_name: name.slice(0, 255),
        meal_type: mealType,
        calories: Math.round(estimate.estimated_calories),
        protein: estimate.estimated_protein_g,
        carbs: estimate.estimated_carbs_g,
        fat: estimate.estimated_fat_g,
        meal_date: today(),
      });
      toast(`${name} added to today's meals`);
    } catch (err) {
      setError(errorMessage(err, "The meal could not be added."));
    } finally {
      setAdding(false);
    }
  };

  return (
    <div>
      <Notice className="mb-3">{error}</Notice>
      <div className="flex gap-2">
        <select
          aria-label="Meal"
          value={mealType}
          onChange={(event) => setMealType(event.target.value)}
          className="cx-input !w-auto"
        >
          {MEAL_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
        <button type="button" onClick={handleAdd} disabled={adding} className="cx-btn-primary flex-1">
          {adding ? <Spinner /> : <Plus size={16} aria-hidden="true" />}
          Add to today
        </button>
      </div>
    </div>
  );
}
