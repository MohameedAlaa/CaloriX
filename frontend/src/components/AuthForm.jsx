import { useState } from "react";
import { errorMessage } from "../lib/errors";
import Notice from "./ui/Notice";
import Spinner from "./ui/Spinner";

/**
 * Form for the sign-in pages. `onSubmit(values)` may throw to show an error.
 * `error` shows one that came from elsewhere on the page.
 */
export default function AuthForm({ children, submitLabel, busyLabel, onSubmit, error: outerError, formRef }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await onSubmit(values);
    } catch (err) {
      setError(errorMessage(err, err.message));
      setBusy(false);
    }
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-5">
      <Notice>{error || outerError}</Notice>
      {children}
      <button type="submit" disabled={busy} className="cx-btn-primary w-full !py-3">
        {busy ? (
          <>
            <Spinner /> {busyLabel}
          </>
        ) : (
          submitLabel
        )}
      </button>
    </form>
  );
}
