import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import mlService from "../../services/mlService";
import { MACROS, formatNumber, round1 } from "../../lib/nutrition";

function Change({ value, unit, goodWhenUp }) {
  const rounded = unit === "kcal" ? Math.round(value) : round1(value);
  if (Math.abs(rounded) < 1) return null;
  const Arrow = rounded > 0 ? ArrowUp : ArrowDown;
  const good = goodWhenUp === undefined ? null : rounded > 0 === goodWhenUp;
  const color = good === null ? "text-[var(--cx-text-muted)]" : good ? "text-primary-400" : "text-amber-400";
  return (
    <span className={`inline-flex items-center gap-0.5 ${color}`}>
      <Arrow size={12} aria-label={rounded > 0 ? "more" : "less"} />
      {Math.abs(rounded)} {unit}
    </span>
  );
}

/** Close alternatives to a food, compared for the same portion. */
export default function SimilarFoods({ food, grams, onSelect }) {
  const [state, setState] = useState({ id: null, foods: [] });

  useEffect(() => {
    const controller = new AbortController();
    mlService
      .getSimilarFoods(food, controller.signal)
      .then((foods) => setState({ id: food.food_id, foods }))
      .catch(() => {}); // a nice extra; not worth an error message
    return () => controller.abort();
  }, [food]);

  if (state.id !== food.food_id || !state.foods.length) return null;

  const share = (grams || 100) / 100;
  return (
    <section aria-label="Similar foods">
      <h4 className="text-sm font-semibold">Similar foods</h4>
      <p className="cx-muted mt-0.5 text-xs">
        Compared with your choice for {formatNumber(grams || 100)} g. Tap one to use it instead.
      </p>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {state.foods.map((other) => (
          <button
            key={other.food_id}
            type="button"
            onClick={() => onSelect(other)}
            className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--cx-border)] bg-[var(--cx-surface-elevated)]/50 p-3 text-start transition-colors hover:border-primary-500/50 hover:bg-[var(--cx-surface-elevated)]"
          >
            <span className="line-clamp-2 text-sm font-medium leading-snug">{other.food_name}</span>
            <span className="text-xs">
              <span className="cx-muted block">{formatNumber(other.calories * share)} kcal</span>
              <span className="mt-1 flex flex-wrap gap-x-2 gap-y-1">
                <Change value={(other.calories - food.calories) * share} unit="kcal" />
                {MACROS.map(({ key, label }) => (
                  <Change
                    key={key}
                    value={(other[`${key}_g`] - food[`${key}_g`]) * share}
                    unit={`g ${label.toLowerCase()}`}
                    goodWhenUp={key === "protein" ? true : undefined}
                  />
                ))}
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
