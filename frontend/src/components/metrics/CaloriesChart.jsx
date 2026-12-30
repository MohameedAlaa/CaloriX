import { useMemo, useState } from "react";
import { formatDay } from "../../lib/date";
import { formatNumber, sum } from "../../lib/nutrition";

const PLOT_HEIGHT = 220;
const STEPS = [100, 200, 250, 500, 1000, 2000, 2500, 5000, 10_000];

/** One bar per day, or per week for long ranges. Days without meals stay empty. */
function toBars(daily) {
  if (daily.length <= 31) {
    return daily.map(({ date, calories, logged }) => ({
      key: date,
      label: formatDay(date),
      tick: daily.length <= 7 ? formatDay(date, { weekday: "short" }) : formatDay(date, { day: "numeric", month: "short" }),
      value: logged ? calories : null,
    }));
  }
  const bars = [];
  for (let end = daily.length; end > 0; end -= 7) {
    const week = daily.slice(Math.max(0, end - 7), end);
    const logged = week.filter((day) => day.logged);
    const short = { day: "numeric", month: "short" };
    bars.unshift({
      key: week[0].date,
      label: `${formatDay(week[0].date, short)} – ${formatDay(week.at(-1).date, short)}`,
      tick: formatDay(week[0].date, short),
      value: logged.length ? Math.round(sum(logged, "calories") / logged.length) : null,
    });
  }
  return bars;
}

function axisTicks(max) {
  const step = STEPS.find((size) => max / size <= 5) ?? Math.ceil(max / 5);
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}

export default function CaloriesChart({ daily, target }) {
  const [active, setActive] = useState(null);
  const bars = useMemo(() => toBars(daily), [daily]);
  const weekly = daily.length > 31;
  const highest = Math.max(target ?? 0, ...bars.map((bar) => bar.value ?? 0), 500);
  const ticks = axisTicks(highest * 1.05);
  const top = ticks.at(-1);
  const height = (value) => (value / top) * PLOT_HEIGHT;
  const tickEvery = bars.length <= 7 ? 1 : Math.ceil(bars.length / 4); // "24 Dec" must fit on a phone
  const describe = ({ label, value }) => `${label}: ${value === null ? "nothing logged" : `${formatNumber(value)} kcal`}`;

  return (
    <div>
      <h2 className="text-lg font-semibold tracking-tight">{weekly ? "Average calories per day, by week" : "Calories per day"}</h2>
      {target !== null && (
        <p className="cx-muted mt-1 flex items-center gap-2 text-sm">
          <span aria-hidden="true" className="w-5 border-t-[1.5px] border-dashed border-[var(--cx-text-muted)]" />
          Your target, {formatNumber(target)} kcal
        </p>
      )}

      <div className="mt-6 flex gap-2 text-xs text-[var(--cx-text-muted)]">
        <div aria-hidden="true" className="relative w-10 shrink-0 tabular-nums" style={{ height: PLOT_HEIGHT }}>
          {ticks.map((tick) => (
            <span key={tick} className="absolute end-0 translate-y-1/2 leading-none" style={{ bottom: height(tick) }}>
              {tick.toLocaleString("en-US")}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative" style={{ height: PLOT_HEIGHT }} onMouseLeave={() => setActive(null)}>
            {ticks.map((tick) => (
              <div key={tick} className="absolute inset-x-0 border-t border-[var(--cx-border)]" style={{ bottom: height(tick) }} />
            ))}
            <div className="absolute inset-0 flex">
              {bars.map((bar, index) => (
                <button
                  key={bar.key}
                  type="button"
                  aria-label={describe(bar)}
                  onMouseEnter={() => setActive(index)}
                  onFocus={() => setActive(index)}
                  onBlur={() => setActive(null)}
                  onClick={() => setActive(index)}
                  className="flex h-full min-w-0 flex-1 cursor-default items-end justify-center px-px !outline-offset-0"
                >
                  {bar.value !== null && (
                    <span
                      className={`w-full max-w-6 rounded-t transition-colors ${active === index ? "bg-primary-400" : "bg-primary-600"}`}
                      style={{ height: Math.max(2, height(bar.value)) }}
                    />
                  )}
                </button>
              ))}
            </div>
            {target !== null && (
              <div
                className="pointer-events-none absolute inset-x-0 border-t-[1.5px] border-dashed border-[var(--cx-text-muted)]"
                style={{ bottom: height(target) }}
              />
            )}
            {active !== null && bars[active] && (
              <div
                className="pointer-events-none absolute z-10 w-max max-w-44 rounded-lg border border-[var(--cx-border-hover)] bg-[var(--cx-surface-elevated)] px-3 py-2 shadow-xl"
                style={{
                  // Slides along its own width so it never leaves the plot.
                  left: `${((active + 0.5) / bars.length) * 100}%`,
                  transform: `translateX(-${((active + 0.5) / bars.length) * 100}%)`,
                  bottom: Math.min(height(bars[active].value ?? 0) + 8, PLOT_HEIGHT - 48),
                }}
              >
                <p className="text-sm font-semibold text-[var(--cx-text)]">
                  {bars[active].value === null ? "Nothing logged" : `${formatNumber(bars[active].value)} kcal`}
                </p>
                <p>{bars[active].label}</p>
              </div>
            )}
          </div>
          <div aria-hidden="true" className="mt-2 flex h-4">
            {bars.map((bar, index) => (
              <span key={bar.key} className="relative min-w-0 flex-1">
                {(bars.length - 1 - index) % tickEvery === 0 && (
                  <span
                    className={`absolute whitespace-nowrap ${
                      index === bars.length - 1 && bars.length > 7 ? "end-0" : "start-1/2 -translate-x-1/2"
                    }`}
                  >
                    {bar.tick}
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cx-muted w-fit cursor-pointer hover:text-primary-400">Show as table</summary>
        <div className="mt-3 max-h-64 overflow-y-auto">
          <table className="w-full tabular-nums">
            <thead className="cx-muted text-start text-xs">
              <tr>
                <th className="py-1.5 text-start font-medium">{weekly ? "Week" : "Day"}</th>
                <th className="py-1.5 text-end font-medium">Calories (kcal)</th>
              </tr>
            </thead>
            <tbody>
              {bars.map((bar) => (
                <tr key={bar.key} className="border-t border-[var(--cx-border)]">
                  <td className="py-1.5">{bar.label}</td>
                  <td className="py-1.5 text-end">{bar.value === null ? "–" : formatNumber(bar.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
