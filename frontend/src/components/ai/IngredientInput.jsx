import { useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { MEAL_TYPES } from "../../lib/nutrition";
import Field from "../ui/Field";
import Spinner from "../ui/Spinner";

const DIETS = ["Vegetarian", "Vegan", "Halal", "Low-carb", "High-protein", "Gluten-free", "Dairy-free", "Keto"];
const MAX_INGREDIENTS = 30;

function ToggleChip({ label, selected, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
        selected
          ? "border-primary-500/50 bg-primary-500/15 text-primary-400"
          : "border-[var(--cx-border)] text-[var(--cx-text-muted)] hover:border-primary-500/30 hover:text-primary-400"
      }`}
    >
      {label}
    </button>
  );
}

export default function IngredientInput({ onSubmit, loading }) {
  const id = useId();
  const inputRef = useRef(null);
  const [ingredients, setIngredients] = useState([]);
  const [text, setText] = useState("");
  const [mealType, setMealType] = useState(null);
  const [diets, setDiets] = useState([]);
  const [maxCalories, setMaxCalories] = useState("");

  /** Current chips plus whatever is typed; also splits pasted lists. */
  const withTyped = () => {
    const typed = text.split(/[,،\n]/).map((item) => item.trim().toLowerCase().slice(0, 80));
    return [...new Set([...ingredients, ...typed.filter(Boolean)])].slice(0, MAX_INGREDIENTS);
  };
  const commit = () => {
    setIngredients(withTyped());
    setText("");
  };

  const handleKeyDown = (event) => {
    if (event.nativeEvent.isComposing) return;
    if (["Enter", ",", "،"].includes(event.key) && text.trim()) {
      event.preventDefault(); // Enter with an empty input submits the form
      commit();
    } else if (event.key === "Backspace" && !text) {
      setIngredients(ingredients.slice(0, -1));
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const list = withTyped();
    commit();
    if (!list.length) return;
    onSubmit({
      ingredients: list,
      meal_type: mealType,
      dietary_preferences: diets.length ? diets : null,
      max_calories: maxCalories ? Number(maxCalories) : null,
    });
  };

  const toggleDiet = (diet) => setDiets(diets.includes(diet) ? diets.filter((item) => item !== diet) : [...diets, diet]);

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor={id} className="cx-label">
          Ingredients
        </label>
        <div
          onClick={() => inputRef.current.focus()}
          className="flex min-h-12 cursor-text flex-wrap items-center gap-2 rounded-xl border border-[var(--cx-border)] bg-[var(--cx-surface-elevated)] px-3 py-2 transition-all focus-within:border-primary-500/60 focus-within:ring-2 focus-within:ring-primary-500/20"
        >
          {ingredients.map((item) => (
            <span key={item} className="inline-flex items-center gap-1 rounded-lg bg-primary-500/15 py-1 pe-1 ps-2.5 text-sm font-medium text-primary-400">
              {item}
              <button
                type="button"
                onClick={() => setIngredients(ingredients.filter((other) => other !== item))}
                aria-label={`Remove ${item}`}
                className="rounded p-1 hover:bg-primary-500/20"
              >
                <X size={12} />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            id={id}
            type="text"
            dir="auto"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={commit}
            placeholder={ingredients.length ? "Add more…" : "chicken, rice, tomatoes"}
            className="min-w-32 flex-1 bg-transparent py-1 text-base outline-none placeholder:text-[var(--cx-text-muted)]/60 sm:text-sm"
          />
        </div>
        <p className="cx-muted mt-1.5 text-xs">Press Enter or a comma after each one.</p>
      </div>

      <details>
        <summary className="cx-muted cursor-pointer text-sm font-medium hover:text-primary-400">More options</summary>
        <div className="mt-4 space-y-4">
          <div role="group" aria-label="Meal">
            <p className="cx-label">Meal</p>
            <div className="flex flex-wrap gap-2">
              {MEAL_TYPES.map((type) => (
                <ToggleChip
                  key={type}
                  label={type}
                  selected={mealType === type}
                  onClick={() => setMealType(mealType === type ? null : type)}
                />
              ))}
            </div>
          </div>
          <div role="group" aria-label="Diet">
            <p className="cx-label">Diet</p>
            <div className="flex flex-wrap gap-2">
              {DIETS.map((diet) => (
                <ToggleChip key={diet} label={diet} selected={diets.includes(diet)} onClick={() => toggleDiet(diet)} />
              ))}
            </div>
          </div>
          <Field
            label="Most calories per meal"
            type="number"
            inputMode="numeric"
            min="50"
            max="3000"
            value={maxCalories}
            onChange={(event) => setMaxCalories(event.target.value)}
            placeholder="500"
          />
        </div>
      </details>

      <button type="submit" disabled={loading || !(ingredients.length || text.trim())} className="cx-btn-primary w-full !py-3">
        {loading && <Spinner />}
        {loading ? "Thinking of meals…" : "Suggest meals"}
      </button>
    </form>
  );
}
