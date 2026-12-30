import { MACROS, formatNumber } from "../../lib/nutrition";

/** Share of energy per macro, with the daily average next to the target. */
export default function MacroSplit({ macros }) {
  const rows = macros.map((macro, index) => ({ ...MACROS[index], ...macro })); // both: protein, carbs, fat
  const hasData = rows.some((row) => row.percent > 0);

  return (
    <div className="cx-card">
      <h2 className="text-lg font-semibold tracking-tight">Where your calories come from</h2>
      {hasData && (
        <div
          role="img"
          aria-label={rows.map((row) => `${row.label} ${row.percent}%`).join(", ")}
          className="mt-5 flex h-7 gap-0.5"
        >
          {rows
            .filter((row) => row.percent > 0)
            .map((row) => (
              <div
                key={row.key}
                title={`${row.label}: ${row.percent}%, ${row.grams} g a day`}
                style={{ width: `${row.percent}%` }}
                className={`flex items-center rounded ps-2 text-xs font-semibold text-black transition hover:brightness-110 ${row.bar}`}
              >
                {row.percent >= 14 && `${row.percent}%`}
              </div>
            ))}
        </div>
      )}
      <table className="mt-5 w-full text-sm">
        <thead className="cx-muted text-xs">
          <tr>
            <th className="pb-2 text-start font-medium">Average per day</th>
            <th className="pb-2 text-end font-medium">Eaten</th>
            <th className="pb-2 text-end font-medium">Target</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-t border-[var(--cx-border)]">
              <td className="flex items-center gap-2 py-2.5 font-medium">
                <span aria-hidden="true" className={`h-3 w-3 rounded-sm ${row.bar}`} />
                {row.label}
              </td>
              <td className="py-2.5 text-end tabular-nums">{formatNumber(row.grams)} g</td>
              <td className="cx-muted py-2.5 text-end tabular-nums">
                {row.target_grams === null ? "–" : `${formatNumber(row.target_grams)} g`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
