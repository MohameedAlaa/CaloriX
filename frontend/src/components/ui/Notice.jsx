import { CircleAlert } from "lucide-react";

/** Inline error, optionally with a retry button. Renders nothing without text. */
export default function Notice({ children, onRetry, className = "" }) {
  if (!children) return null;
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300 ${className}`}
    >
      <CircleAlert size={18} aria-hidden="true" className="shrink-0" />
      <p className="min-w-0 flex-1" dir="auto">
        {children}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="font-semibold underline underline-offset-4 hover:text-red-200"
        >
          Try again
        </button>
      )}
    </div>
  );
}
