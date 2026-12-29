/**
 * Days are plain "YYYY-MM-DD" strings in the user's own time zone.
 * `Date#toISOString` must not be used for this: it returns the UTC day, which
 * is still yesterday in Egypt until 2-3 am.
 */
export function toDay(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, "0")}`;
}

export const today = () => toDay(new Date());

/** Parse a day at local midnight (`new Date("2026-01-15")` would be UTC). */
export function parseDay(day) {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

export function addDays(day, count) {
  const date = parseDay(day);
  date.setDate(date.getDate() + count);
  return toDay(date);
}

export function formatDay(day, options = { weekday: "short", day: "numeric", month: "short" }) {
  return parseDay(day).toLocaleDateString("en-GB", options);
}

/** "Today", "Yesterday", "Tomorrow" or a formatted date. */
export function dayLabel(day) {
  const now = today();
  if (day === now) return "Today";
  if (day === addDays(now, -1)) return "Yesterday";
  if (day === addDays(now, 1)) return "Tomorrow";
  return formatDay(day);
}
