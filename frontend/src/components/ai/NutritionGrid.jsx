import { MACROS, formatNumber } from "../../lib/nutrition";

/** Calories and macros of an AI estimate (`estimated_*` fields). */
export default function NutritionGrid({ estimate }) {
  const cells = [
    { label: "Calories", value: estimate.estimated_calories, unit: "", dot: "bg-primary-400" },
    ...MACROS.map(({ key, label, bar }) => ({ label, value: estimate[`estimated_${key}_g`], unit: " g", dot: bar })),
  ];
  return (
    <dl className="grid grid-cols-4 gap-2">
      {cells.map(({ label, value, unit, dot }) => (
        <div key={label} className="flex flex-col-reverse items-center rounded-lg bg-[var(--cx-surface-elevated)] px-1 py-3">
          <dt className="cx-muted mt-1 flex items-center gap-1.5 text-xs">
            <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dot}`} />
            {label}
          </dt>
          <dd className="text-lg font-semibold">
            {formatNumber(value)}
            {unit}
          </dd>
        </div>
      ))}
    </dl>
  );
}
