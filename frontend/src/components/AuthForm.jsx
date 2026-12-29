import { useState } from "react";
import { errorMessage } from "../lib/errors";
import { LogoMark } from "./Logo";
import Field from "./ui/Field";
import Notice from "./ui/Notice";
import Spinner from "./ui/Spinner";

/** Shared card for login and register. `onSubmit` may throw to show an error. */
export default function AuthForm({ title, subtitle, fields, submitLabel, busyLabel, onSubmit, footer }) {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setSubmitting(true);
    setError("");
    try {
      await onSubmit(values);
    } catch (err) {
      setError(errorMessage(err, err.message));
      setSubmitting(false);
    }
  };

  return (
    <section className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <LogoMark size={56} className="mx-auto mb-4" />
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          <p className="cx-muted mt-2">{subtitle}</p>
        </div>
        <div className="cx-card">
          <Notice className="mb-5">{error}</Notice>
          <form onSubmit={handleSubmit} className="space-y-5">
            {fields.map((field) => (
              <Field key={field.name} required {...field} />
            ))}
            <button type="submit" disabled={submitting} className="cx-btn-primary w-full !py-3">
              {submitting ? (
                <>
                  <Spinner /> {busyLabel}
                </>
              ) : (
                submitLabel
              )}
            </button>
          </form>
          <p className="cx-muted mt-6 text-center text-sm">{footer}</p>
        </div>
      </div>
    </section>
  );
}
