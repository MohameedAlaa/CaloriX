import { Link } from "react-router-dom";
import { MACROS, formatNumber } from "../../lib/nutrition";
import Meter from "../ui/Meter";

export function CalorieSummary({ summary, title = "Calories" }) {
  const { total_calories: eaten, target_calories: target, remaining_calories: remaining } = summary;
  const over = target !== null && remaining < 0;

  return (
    <div className="cx-card border-primary-500/20 bg-gradient-to-br from-[var(--cx-surface)] to-primary-500/5">
      <h2 className="text-lg font-bold tracking-tight">{title}</h2>
      <div className="mt-4 flex items-end justify-between gap-4">
        <p className="text-4xl font-extrabold">
          {formatNumber(eaten)}
          <span className="cx-muted ms-1.5 text-sm font-normal">
            {target === null ? "kcal" : `of ${formatNumber(target)} kcal`}
          </span>
        </p>
        {target !== null && (
          <p className="text-end">
            <span className={`text-xl font-bold ${over ? "text-red-400" : "text-primary-400"}`}>
              {formatNumber(Math.abs(remaining))}
            </span>
            <span className="cx-muted block text-xs">{over ? "kcal over" : "kcal left"}</span>
          </p>
        )}
      </div>
      {target === null ? (
        <p className="cx-muted mt-4 text-sm">
          <Link to="/profile" className="font-medium text-primary-400 hover:text-primary-300">
            Set up your profile
          </Link>{" "}
          to get a daily target.
        </p>
      ) : (
        <Meter
          value={eaten}
          target={target}
          bar={over ? "bg-red-500" : "bg-primary-500"}
          label="Calories eaten"
          className="mt-5 h-3"
        />
      )}
    </div>
  );
}

export function MacroSummary({ summary }) {
  return (
    <div className="cx-card">
      <h2 className="text-lg font-bold tracking-tight">Macros</h2>
      <div className="mt-5 space-y-5">
        {MACROS.map(({ key, label, Icon, bar, text }) => {
          const target = summary[`target_${key}`];
          return (
            <div key={key}>
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-medium">
                  <Icon size={16} aria-hidden="true" className={text} />
                  {label}
                </span>
                <span className="font-medium">
                  {formatNumber(summary[`total_${key}`])} g
                  {target !== null && <span className="cx-muted font-normal"> / {formatNumber(target)} g</span>}
                </span>
              </div>
              <Meter value={summary[`total_${key}`]} target={target} bar={bar} label={label} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
