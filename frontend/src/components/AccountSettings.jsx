import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useAuthConfig } from "../hooks/useAuthConfig";
import { errorMessage } from "../lib/errors";
import Field from "./ui/Field";
import Notice from "./ui/Notice";
import Spinner from "./ui/Spinner";
import { useToast } from "./ui/Toast";

/** Small form that submits its values and shows its own error. */
function AccountForm({ onSubmit, children, submitLabel, danger = false, onCancel }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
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
    <form onSubmit={handleSubmit} className="mt-4 space-y-5">
      <Notice>{error}</Notice>
      {children}
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="cx-btn-ghost">
          Cancel
        </button>
        <button type="submit" disabled={busy} className={danger ? "cx-btn-danger" : "cx-btn-primary"}>
          {busy && <Spinner />}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

export default function AccountSettings() {
  const { user, changePassword, deleteAccount } = useAuth();
  const toast = useToast();
  const config = useAuthConfig();
  const hasPassword = user.has_password !== false;
  const [open, setOpen] = useState(null); // "password" | "delete"
  const close = () => setOpen(null);

  const handlePassword = async ({ current, next, confirm }) => {
    if (next !== confirm) throw new Error("Passwords do not match.");
    await changePassword(current, next);
    close();
    toast("Password changed. Other devices were signed out.");
  };

  return (
    <section aria-labelledby="account" className="cx-card mt-6 divide-y divide-[var(--cx-border)]">
      <div className="pb-5">
        <h2 id="account" className="text-lg font-semibold tracking-tight">
          Account
        </h2>
        <p className="cx-muted mt-1 text-sm [overflow-wrap:anywhere]">
          {user.username} · {user.email}
        </p>
      </div>

      <div className="py-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-medium">Password</h3>
            {!hasPassword && <p className="cx-muted mt-1 text-sm">None yet. You sign in without one.</p>}
          </div>
          {!hasPassword && config?.email_codes && (
            <Link to="/forgot-password" state={{ email: user.email, from: "/profile" }} className="cx-btn-ghost shrink-0">
              Set a password
            </Link>
          )}
          {hasPassword && open !== "password" && (
            <button type="button" onClick={() => setOpen("password")} className="cx-btn-ghost">
              Change password
            </button>
          )}
        </div>
        {open === "password" && (
          <AccountForm onSubmit={handlePassword} submitLabel="Update password" onCancel={close}>
            <Field label="Current password" name="current" type="password" autoComplete="current-password" required />
            <Field label="New password" name="next" type="password" autoComplete="new-password" required minLength={8} maxLength={128} hint="At least 8 characters" />
            <Field label="Confirm new password" name="confirm" type="password" autoComplete="new-password" required />
          </AccountForm>
        )}
      </div>

      <div className="pt-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-medium">Delete account</h3>
            <p className="cx-muted mt-1 text-sm">Removes your profile, meals and chats for good.</p>
          </div>
          {open !== "delete" && (
            <button type="button" onClick={() => setOpen("delete")} className="cx-btn-ghost shrink-0 hover:!border-red-400/40 hover:!text-red-400">
              Delete
            </button>
          )}
        </div>
        {open === "delete" && (
          <AccountForm onSubmit={deleteAccount} submitLabel="Delete my account" danger onCancel={close}>
            {hasPassword ? (
              <Field label="Your password" name="password" type="password" autoComplete="current-password" required hint="This cannot be undone." />
            ) : (
              <Field label="Type your email address to confirm" name="email" type="email" autoComplete="off" placeholder={user.email} required hint="This cannot be undone." />
            )}
          </AccountForm>
        )}
      </div>
    </section>
  );
}
