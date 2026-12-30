import { Clock, CookingPot } from "lucide-react";
import AddMealButton from "./AddMealButton";
import NutritionGrid from "./NutritionGrid";

function IngredientList({ title, items, className }) {
  if (!items.length) return null;
  return (
    <div>
      <h4 className="cx-muted mb-1.5 text-xs font-medium">{title}</h4>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((item, index) => (
          <li key={index} className={`rounded-md px-2 py-0.5 text-xs font-medium ${className}`}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function MealSuggestionCard({ suggestion }) {
  const { name, description, meal_type, macro_fit_score: fit, prep_time_minutes: prep, cook_time_minutes: cook } = suggestion;

  return (
    <article className="cx-card animate-fade-up space-y-5">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold tracking-tight">{name}</h3>
          <p className="cx-muted mt-1 text-sm leading-relaxed">{description}</p>
          <p className="cx-muted mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <span>{meal_type}</span>
            {prep !== null && (
              <span className="flex items-center gap-1">
                <Clock size={14} aria-hidden="true" /> Prep {prep} min
              </span>
            )}
            {cook !== null && (
              <span className="flex items-center gap-1">
                <CookingPot size={14} aria-hidden="true" /> Cook {cook} min
              </span>
            )}
          </p>
        </div>
        {fit !== null && (
          <p
            title="How well this meal fits what is left of today's targets"
            className="shrink-0 rounded-xl bg-primary-500/10 px-3 py-2 text-center"
          >
            <span className="block text-xl font-semibold text-primary-400">{Math.round(fit)}</span>
            <span className="cx-muted text-xs">fit / 100</span>
          </p>
        )}
      </header>

      <NutritionGrid estimate={suggestion} />
      <IngredientList title="From your kitchen" items={suggestion.ingredients_used} className="bg-primary-500/10 text-primary-400" />
      <IngredientList title="You also need" items={suggestion.additional_ingredients} className="bg-amber-500/10 text-amber-400" />

      {suggestion.instructions.length > 0 && (
        <details className="group rounded-xl border border-[var(--cx-border)]">
          <summary className="cx-muted cursor-pointer px-4 py-2.5 text-sm font-medium hover:text-primary-400">
            How to make it ({suggestion.instructions.length} steps)
          </summary>
          <ol className="list-decimal space-y-2 pb-4 pe-4 ps-9 text-sm leading-relaxed marker:text-primary-400">
            {suggestion.instructions.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </details>
      )}

      <AddMealButton name={name} estimate={suggestion} suggestedType={meal_type} />
    </article>
  );
}
