import { useState } from "react";
import { Mail } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../lib/errors";
import GoogleButton from "./GoogleButton";
import Spinner from "./ui/Spinner";

/**
 * Google and "email me a code", as far as the server has them. They sit below
 * the form so that it does not move when the server's answer arrives.
 */
export default function OtherWaysIn({ config, onEmailCode, onError }) {
  const { signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const clientId = config?.google_client_id;
  const canEmail = Boolean(onEmailCode && config?.email_codes);

  const run = async (action) => {
    setBusy(true);
    onError("");
    try {
      await action();
    } catch (err) {
      onError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!clientId && !canEmail) return null;
  return (
    <div className="mt-6 space-y-3">
      <div className="cx-muted flex items-center gap-3 pb-2 text-sm before:h-px before:flex-1 before:bg-[var(--cx-border)] after:h-px after:flex-1 after:bg-[var(--cx-border)]">
        or
      </div>
      {clientId && (
        <GoogleButton clientId={clientId} onCredential={(credential) => run(() => signInWithGoogle(credential))} />
      )}
      {canEmail && (
        <button type="button" disabled={busy} onClick={() => run(onEmailCode)} className="cx-btn-ghost w-full">
          {busy ? <Spinner /> : <Mail size={18} aria-hidden="true" />}
          Email me a sign-in code
        </button>
      )}
    </div>
  );
}
