import { createContext, useCallback, useContext, useRef, useState } from "react";
import { CircleCheck, X } from "lucide-react";

const ToastContext = createContext(null);
const VISIBLE_MS = 6_000;

/** One short message at a time, with an optional action such as Undo. */
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const hide = useCallback(() => setToast(null), []);

  const show = useCallback(
    (message, action = null) => {
      clearTimeout(timer.current);
      setToast({ message, action, id: Date.now() });
      timer.current = setTimeout(hide, VISIBLE_MS);
    },
    [hide],
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:justify-end">
        {toast && (
          <div
            key={toast.id}
            className="pointer-events-auto flex max-w-md animate-fade-up items-center gap-3 rounded-xl border border-primary-500/40 bg-[var(--cx-surface-elevated)] py-2 pe-2 ps-4 text-sm shadow-2xl"
          >
            <CircleCheck size={18} className="shrink-0 text-primary-400" aria-hidden="true" />
            <p className="min-w-0 [overflow-wrap:anywhere]">{toast.message}</p>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  hide();
                  toast.action.onClick();
                }}
                className="rounded-lg px-2 py-1.5 font-semibold text-primary-400 hover:bg-primary-500/10"
              >
                {toast.action.label}
              </button>
            )}
            <button type="button" onClick={hide} className="cx-icon-btn !h-8 !w-8" aria-label="Dismiss">
              <X size={16} />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

/** @returns {(message: string, action?: { label: string, onClick: () => void }) => void} */
export const useToast = () => useContext(ToastContext);
