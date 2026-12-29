import { Pencil, Trash2 } from "lucide-react";
import { MACROS, MEAL_TYPES, formatNumber, sum } from "../../lib/nutrition";
import { CategoryChip } from "./MealForm";

function MealRow({ meal, onEdit, onDelete }) {
  return (
    <li className={`flex items-center gap-2 py-3 ps-5 sm:ps-6 ${onEdit ? "pe-2" : "pe-5 sm:pe-6"}`}>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium [overflow-wrap:anywhere]" dir="auto">
            {meal.food_name}
          </span>
          {meal.food_category && <CategoryChip category={meal.food_category} predicted={meal.is_ai_predicted} />}
        </p>
        <p className="cx-muted mt-1 flex flex-wrap gap-x-3 text-xs">
          {meal.portion_g && <span>{formatNumber(meal.portion_g)} g</span>}
          {MACROS.map(({ key, label }) => (
            <span key={key}>
              {label} {meal[key]} g
            </span>
          ))}
        </p>
      </div>
      <p className="shrink-0 font-semibold">
        {formatNumber(meal.calories)} <span className="cx-muted text-xs font-normal">kcal</span>
      </p>
      {onEdit && (
        <div className="flex shrink-0">
          <button type="button" onClick={() => onEdit(meal)} className="cx-icon-btn" aria-label={`Edit ${meal.food_name}`}>
            <Pencil size={16} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(meal)}
            className="cx-icon-btn hover:!text-red-400"
            aria-label={`Delete ${meal.food_name}`}
          >
            <Trash2 size={16} />
          </button>
        </div>
      )}
    </li>
  );
}

/** Meals grouped by meal type. Read-only without `onEdit` and `onDelete`. */
export default function MealList({ meals, onEdit, onDelete }) {
  return MEAL_TYPES.map((type) => {
    const group = meals.filter((meal) => meal.meal_type === type);
    if (!group.length) return null;
    return (
      <section key={type} className="cx-card overflow-hidden !p-0">
        <div className="flex items-center justify-between border-b border-[var(--cx-border)] bg-[var(--cx-surface-elevated)] px-5 py-3 sm:px-6">
          <h3 className="font-semibold">{type}</h3>
          <p className="cx-muted text-sm font-medium">{formatNumber(sum(group, "calories"))} kcal</p>
        </div>
        <ul className="divide-y divide-[var(--cx-border)]">
          {group.map((meal) => (
            <MealRow key={meal.id} meal={meal} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </ul>
      </section>
    );
  });
}
