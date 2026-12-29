/** Progress towards a target. Values above the target fill the whole track. */
export default function Meter({ value, target, bar = "bg-primary-500", label, className = "h-2.5" }) {
  const percent = target ? Math.min(100, Math.round((value / target) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={`w-full overflow-hidden rounded-full bg-[var(--cx-border)] ${className}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${bar}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
