import { useId, useState } from "react";

const LENGTH = 6;

/** Digits only, also from Arabic keyboards ("٤") and pasted text ("123 456"). */
const digits = (text) =>
  text
    .replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660)
    .replace(/\D/g, "")
    .slice(0, LENGTH);

/** One real input under six boxes, so paste and SMS/email autofill just work. */
export default function CodeInput({ value, onChange, inputRef, invalid }) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const current = Math.min(value.length, LENGTH - 1);

  return (
    <div>
      <label htmlFor={id} className="cx-label">
        6-digit code
      </label>
      <div dir="ltr" className="relative">
        <div aria-hidden="true" className="grid grid-cols-6 gap-2">
          {Array.from({ length: LENGTH }, (_, i) => (
            <div
              key={i}
              className={`flex h-14 items-center justify-center rounded-xl border bg-[var(--cx-surface-elevated)] text-2xl font-semibold tabular-nums transition-colors ${
                focused && i === current
                  ? "border-primary-400 ring-2 ring-primary-500/25"
                  : invalid
                    ? "border-red-400/50"
                    : "border-[var(--cx-border)]"
              }`}
            >
              {value[i]}
            </div>
          ))}
        </div>
        <input
          ref={inputRef}
          id={id}
          name="code"
          value={value}
          onChange={(event) => onChange(digits(event.target.value))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSelect={(event) => {
            // The boxes show no cursor position, so it stays at the end.
            const end = event.target.value.length;
            if (event.target.selectionStart !== end) event.target.setSelectionRange(end, end);
          }}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-invalid={invalid || undefined}
          required
          minLength={LENGTH}
          autoFocus
          className="absolute inset-0 h-full w-full cursor-text rounded-xl bg-transparent text-base text-transparent caret-transparent outline-none"
        />
      </div>
    </div>
  );
}
