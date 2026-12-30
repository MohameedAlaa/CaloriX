import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * A labelled input. Pass `children` (options) to get a select instead.
 * `labelAside` goes at the end of the label row, e.g. a link.
 * Password inputs get a button to show what was typed.
 */
export default function Field({ label, labelAside, hint, children, className = "", inputClassName = "", type, ...props }) {
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const Input = children ? "select" : "input";
  const isPassword = type === "password";
  const ToggleIcon = revealed ? EyeOff : Eye;

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="cx-label">
          {label}
        </label>
        {labelAside}
      </div>
      <div className="relative">
        <Input
          id={id}
          type={isPassword && revealed ? "text" : type}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={`cx-input ${isPassword ? "!pe-12" : ""} ${inputClassName}`}
          {...props}
        >
          {children}
        </Input>
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed(!revealed)}
            aria-label={`${revealed ? "Hide" : "Show"} ${label.toLowerCase()}`}
            className="cx-icon-btn absolute end-1 top-1/2 -translate-y-1/2 hover:!bg-transparent"
          >
            <ToggleIcon size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="cx-muted mt-1.5 text-xs">
          {hint}
        </p>
      )}
    </div>
  );
}
