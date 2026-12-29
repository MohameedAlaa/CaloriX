import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import mealService from "../../services/mealService";
import mlService from "../../services/mlService";
import { errorMessage } from "../../lib/errors";
import { MEAL_TYPES, mealTypeForNow, round1 } from "../../lib/nutrition";
import Field from "../ui/Field";
import Notice from "../ui/Notice";
import Spinner from "../ui/Spinner";
import FoodSearch from "./FoodSearch";
import SimilarFoods from "./SimilarFoods";

const NUTRIENTS = [
  { key: "calories", label: "Calories", placeholder: "kcal", step: 1 },
  { key: "protein", label: "Protein (g)", placeholder: "0" },
  { key: "carbs", label: "Carbs (g)", placeholder: "0" },
  { key: "fat", label: "Fat (g)", placeholder: "0" },
];

const roundFor = (key, value) => (key === "calories" ? Math.round(value) : round1(value));

/** Nutrients for one gram; lets the form follow the portion size. */
const perGramOf = (values, grams) =>
  Object.fromEntries(NUTRIENTS.map(({ key }) => [key, Number(values[key]) / grams]));

const scale = (perGram, grams) =>
  Object.fromEntries(NUTRIENTS.map(({ key }) => [key, String(roundFor(key, perGram[key] * grams))]));

function initialForm(meal) {
  if (!meal) {
    return { food_name: "", portion_g: "", calories: "", protein: "", carbs: "", fat: "", meal_type: mealTypeForNow() };
  }
  const { food_name, meal_type } = meal;
  const numbers = ["portion_g", "calories", "protein", "carbs", "fat"].map((key) => [key, String(meal[key] ?? "")]);
  return { food_name, meal_type, ...Object.fromEntries(numbers) };
}

/** Add a meal to `day`, or edit `meal`. */
export default function MealForm({ day, meal, onSaved, onCancel }) {
  const [form, setForm] = useState(() => initialForm(meal));
  const [perGram, setPerGram] = useState(() => (meal?.portion_g ? perGramOf(meal, meal.portion_g) : null));
  const [food, setFood] = useState(null); // chosen from the food table
  // Category of a known food; it stops applying when the name is changed.
  const [known, setKnown] = useState(
    meal && { name: meal.food_name, category: meal.food_category, predicted: meal.is_ai_predicted },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const name = form.food_name.trim();
  const category = known?.name === name ? known : null;
  const canPredict = !category && name.length >= 3 && form.calories !== "";
  const { portion_g, calories, protein, carbs, fat } = form;

  // Ask the classifier for a category while the user fills in their own food.
  useEffect(() => {
    if (!canPredict) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { predicted_category } = await mlService.predictCategory(
          {
            food_name: name,
            calories: Number(calories),
            protein_g: Number(protein),
            carbs_g: Number(carbs),
            fat_g: Number(fat),
            weight_g: Number(portion_g) || null,
          },
          controller.signal,
        );
        setKnown({ name, category: predicted_category, predicted: true });
      } catch {
        // The category is optional; the meal can be saved without it.
      }
    }, 600);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [canPredict, name, calories, protein, carbs, fat, portion_g]);

  const setValue = (key) => (event) => {
    const { value } = event.target;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectFood = (selected) => {
    const grams = Number(food && portion_g ? portion_g : selected.serving_size_g);
    const base = perGramOf(
      { calories: selected.calories, protein: selected.protein_g, carbs: selected.carbs_g, fat: selected.fat_g },
      100,
    );
    setFood(selected);
    setPerGram(base);
    setKnown({ name: selected.food_name, category: selected.category, predicted: false });
    setForm((prev) => ({
      ...prev,
      food_name: selected.food_name,
      portion_g: String(grams),
      ...scale(base, grams),
    }));
  };

  const handlePortion = (event) => {
    const { value } = event.target;
    const grams = Number(value);
    setForm((prev) => ({
      ...prev,
      portion_g: value,
      ...(perGram && grams > 0 ? scale(perGram, grams) : {}),
    }));
  };

  const handleNutrient = (key) => (event) => {
    const { value } = event.target;
    setForm((prev) => ({ ...prev, [key]: value }));
    const grams = Number(portion_g);
    if (perGram && grams > 0) setPerGram({ ...perGram, [key]: Number(value) / grams });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      food_name: name,
      portion_g: Number(portion_g) || null,
      calories: Math.round(Number(calories)),
      protein: Number(protein),
      carbs: Number(carbs),
      fat: Number(fat),
      meal_type: form.meal_type,
      food_category: category?.category ?? null,
      is_ai_predicted: Boolean(category?.category && category.predicted),
    };
    try {
      if (meal) await mealService.updateMeal(meal.id, payload);
      else await mealService.addMeal({ ...payload, meal_date: day });
      onSaved(payload.food_name);
    } catch (err) {
      setError(errorMessage(err, "The meal could not be saved. Please try again."));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="cx-card animate-fade-up space-y-5 !border-primary-500/40">
      <h3 className="text-lg font-semibold">{meal ? "Edit meal" : "Add a meal"}</h3>
      <Notice>{error}</Notice>

      <FoodSearch
        value={form.food_name}
        onChange={(food_name) => setForm((prev) => ({ ...prev, food_name }))}
        onSelect={handleSelectFood}
        autoFocus={!meal}
      />

      <div className="grid grid-cols-2 gap-4">
        <Field
          label="Portion (g)"
          type="number"
          inputMode="decimal"
          min="0.1"
          max="10000"
          step="any"
          value={portion_g}
          onChange={handlePortion}
          placeholder="Optional"
        />
        <Field label="Meal" value={form.meal_type} onChange={setValue("meal_type")}>
          {MEAL_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {NUTRIENTS.map(({ key, label, placeholder, step }) => (
          <Field
            key={key}
            label={label}
            type="number"
            inputMode="decimal"
            min="0"
            max={key === "calories" ? 20000 : 5000}
            step={step ?? "any"}
            required={key === "calories"}
            value={form[key]}
            onChange={handleNutrient(key)}
            placeholder={placeholder}
          />
        ))}
      </div>
      <p className="cx-muted !mt-2 text-xs">
        {perGram
          ? "Values follow the portion. Change any of them if your label says otherwise."
          : "Enter the totals for what you ate."}
      </p>

      {category?.category && (
        <p className="cx-muted flex items-center gap-2 text-sm">
          Category: <CategoryChip category={category.category} predicted={category.predicted} />
        </p>
      )}

      {food && food.food_name === name && (
        <SimilarFoods food={food} grams={Number(portion_g)} onSelect={handleSelectFood} />
      )}

      <div className="flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="cx-btn-ghost">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="cx-btn-primary">
          {saving && <Spinner />}
          {meal ? "Save changes" : "Save meal"}
        </button>
      </div>
    </form>
  );
}

export function CategoryChip({ category, predicted }) {
  return (
    <span className="cx-chip" title={predicted ? "Category predicted by AI" : undefined}>
      {predicted && <Sparkles size={10} aria-label="AI" className="text-primary-400" />}
      {category}
    </span>
  );
}
