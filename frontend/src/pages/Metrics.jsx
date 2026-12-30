import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { CircleAlert, CircleCheck, Info } from "lucide-react";
import CaloriesChart from "../components/metrics/CaloriesChart";
import MacroSplit from "../components/metrics/MacroSplit";
import Notice from "../components/ui/Notice";
import { PageLoader } from "../components/ui/Spinner";
import useLoad from "../hooks/useLoad";
import { dayLabel } from "../lib/date";
import { errorMessage } from "../lib/errors";
import { formatNumber } from "../lib/nutrition";
import metricsService from "../services/metricsService";

const RANGES = [
  { key: "7D", label: "7 days" },
  { key: "30D", label: "30 days" },
  { key: "90D", label: "90 days" },
];
const INSIGHT_ICONS = {
  success: { Icon: CircleCheck, color: "text-primary-400" },
  warning: { Icon: CircleAlert, color: "text-amber-400" },
  info: { Icon: Info, color: "text-blue-400" },
};

function Stat({ label, value, unit, note }) {
  return (
    <div className="cx-card">
      <p className="cx-muted text-sm">{label}</p>
      <p className="mt-2 text-3xl font-semibold">
        {value} <span className="cx-muted text-sm font-normal">{unit}</span>
      </p>
      <p className="cx-muted mt-1 text-xs">{note}</p>
    </div>
  );
}

export default function Metrics() {
  const [range, setRange] = useState("7D");
  const { data, error, loading, reload } = useLoad(useCallback(() => metricsService.getMetrics(range), [range]));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Metrics</h1>
      <p className="cx-muted mt-1">How your eating compares with your goal. Days without meals are left out of averages.</p>

      <div role="group" aria-label="Time range" className="mt-6 inline-flex rounded-xl border border-[var(--cx-border)] p-1">
        {RANGES.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={range === key}
            onClick={() => setRange(key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              range === key ? "bg-primary-500 text-primary-950" : "text-[var(--cx-text-muted)] hover:text-[var(--cx-text)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <Notice onRetry={reload} className="mt-6">
          {errorMessage(error, "Your metrics could not be loaded.")}
        </Notice>
      )}
      {!data && loading && <PageLoader label="Loading metrics…" />}

      {data && (
        <div aria-busy={loading} className={`mt-6 space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            <Stat
              label="Average intake"
              value={data.days_logged ? formatNumber(data.average_calories) : "–"}
              unit="kcal"
              note={data.target_calories ? `Target ${formatNumber(data.target_calories)} kcal` : "Per logged day"}
            />
            <Stat
              label="Days on target"
              value={data.target_calories ? data.days_on_target : "–"}
              unit={data.target_calories ? `of ${data.days_logged}` : ""}
              note="Within 10% of your target"
            />
            <Stat label="Streak" value={data.streak} unit={data.streak === 1 ? "day" : "days"} note="Logged in a row" />
            <Stat
              label="Meals logged"
              value={formatNumber(data.meals_logged)}
              unit=""
              note={`On ${data.days_logged} of ${data.days} days`}
            />
          </div>

          {data.days_logged === 0 ? (
            <div className="cx-card border-dashed py-14 text-center">
              <p className="cx-muted">No meals in this period. Your charts appear here once you log some.</p>
              <Link to="/meals?add" className="cx-btn-primary mt-5">
                Log a meal
              </Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
                <div className="cx-card lg:col-span-2">
                  <CaloriesChart daily={data.daily} target={data.target_calories} />
                </div>
                <MacroSplit macros={data.macros} />
              </div>

              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
                <div className="cx-card">
                  <h2 className="text-lg font-semibold tracking-tight">Insights</h2>
                  <ul className="mt-4 space-y-4">
                    {data.insights.map(({ title, description, type }) => {
                      const { Icon, color } = INSIGHT_ICONS[type];
                      return (
                        <li key={title} className="flex gap-3 text-sm">
                          <Icon size={18} aria-hidden="true" className={`mt-0.5 shrink-0 ${color}`} />
                          <div>
                            <p className="font-medium">{title}</p>
                            <p className="cx-muted mt-0.5">{description}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <div className="cx-card">
                  <h2 className="text-lg font-semibold tracking-tight">Latest meals</h2>
                  <ul className="mt-2 divide-y divide-[var(--cx-border)] text-sm">
                    {data.recent_activity.map((meal) => (
                      <li key={meal.id} className="flex items-center justify-between gap-4 py-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium" dir="auto">
                            {meal.title}
                          </p>
                          <p className="cx-muted text-xs">{dayLabel(meal.meal_date)}</p>
                        </div>
                        <p className="shrink-0 font-semibold tabular-nums">{formatNumber(meal.calories)} kcal</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
