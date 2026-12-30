import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import AuthLayout from "../components/AuthLayout";
import CodeInput from "../components/CodeInput";
import Field from "../components/ui/Field";
import Notice from "../components/ui/Notice";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../lib/errors";
import authService from "../services/authService";

const RESEND_AFTER_S = 30;

function ResendCode({ challengeId, onSent }) {
  const [left, setLeft] = useState(RESEND_AFTER_S);
  const [message, setMessage] = useState({ text: "" });

  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  const resend = async () => {
    setLeft(RESEND_AFTER_S);
    setMessage({ text: "" });
    try {
      await authService.resendCode(challengeId);
      setMessage({ text: "New code sent. The previous one no longer works." });
      onSent();
    } catch (err) {
      setMessage({ text: errorMessage(err), failed: true });
    }
  };

  return (
    <div className="mt-6 text-sm">
      {message.failed ? (
        <Notice className="mb-3">{message.text}</Notice>
      ) : (
        <p role="status" className={message.text ? "mb-3 text-primary-300" : "sr-only"}>
          {message.text}
        </p>
      )}
      <p className="cx-muted">
        Nothing in your inbox? Look in spam, or{" "}
        {left > 0 ? (
          <span className="tabular-nums">send a new code in {left}s.</span>
        ) : (
          <button type="button" onClick={resend} className="cx-link">
            send a new code
          </button>
        )}
      </p>
    </div>
  );
}

/**
 * Enter the emailed code. The challenge lives in the history entry, so it
 * survives a reload, e.g. when a phone drops the tab while its owner is in
 * the mail app.
 */
export default function VerifyCode() {
  const { verifyCode } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [failed, setFailed] = useState(false);
  const form = useRef(null);
  const input = useRef(null);

  if (!state?.challenge) return <Navigate to="/login" replace />;
  const { challenge, purpose, from } = state;
  const isReset = purpose === "reset";

  const change = (value) => {
    setCode(value);
    setFailed(false);
    // Nothing else to fill in: go on as soon as the code is complete.
    if (value.length === 6 && value !== code && !isReset) {
      setTimeout(() => form.current?.requestSubmit());
    }
  };

  const submit = async ({ password }) => {
    try {
      await verifyCode({ challenge_id: challenge.challenge_id, code, new_password: password });
    } catch (err) {
      if (err.response?.status === 400) {
        setFailed(true);
        setCode("");
        input.current?.focus();
      }
      throw err;
    }
    navigate(from ?? "/dashboard", { replace: true });
  };

  return (
    <AuthLayout
      title={isReset ? "Choose a new password" : "Check your email"}
      subtitle={
        purpose === "signup" ? (
          <>
            We sent a code to <strong className="font-medium text-[var(--cx-text)]">{challenge.email}</strong>. Enter it to
            create your account.
          </>
        ) : (
          <>
            If <strong className="font-medium text-[var(--cx-text)]">{challenge.email}</strong> has a CaloriX account, a
            code is on its way there.
          </>
        )
      }
      footer={
        <Link to={purpose === "signup" ? "/register" : isReset ? "/forgot-password" : "/login"} state={{ from }} className="cx-link">
          Use a different email
        </Link>
      }
    >
      <AuthForm
        formRef={form}
        onSubmit={submit}
        submitLabel={isReset ? "Save password" : purpose === "signup" ? "Create account" : "Sign in"}
        busyLabel={isReset ? "Saving…" : purpose === "signup" ? "Creating account…" : "Signing in…"}
      >
        <CodeInput value={code} onChange={change} inputRef={input} invalid={failed} />
        {isReset && (
          <Field label="New password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} hint="At least 8 characters. Your other devices will be signed out." />
        )}
      </AuthForm>
      <ResendCode challengeId={challenge.challenge_id} onSent={() => setCode("")} />
    </AuthLayout>
  );
}
