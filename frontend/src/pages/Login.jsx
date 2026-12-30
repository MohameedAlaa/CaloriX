import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import AuthLayout from "../components/AuthLayout";
import OtherWaysIn from "../components/OtherWaysIn";
import Field from "../components/ui/Field";
import { useAuth } from "../context/AuthContext";
import { useAuthConfig } from "../hooks/useAuthConfig";
import authService from "../services/authService";

export default function Login() {
  const { login } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();
  const config = useAuthConfig();
  const [error, setError] = useState("");
  const form = useRef(null);
  const from = state?.from;

  const enterCode = (challenge) => navigate("/verify", { state: { from, challenge, purpose: "login" } });

  // GuestRoute redirects as soon as the user is signed in.
  const submit = async ({ email, password }) => {
    setError("");
    const challenge = await login(email, password);
    if (challenge) enterCode(challenge);
  };

  const emailCode = async () => {
    const { email } = form.current.elements;
    if (email.reportValidity()) enterCode(await authService.requestCode(email.value, "login"));
  };

  return (
    <AuthLayout
      title="Welcome back"
      footer={
        <>
          New to CaloriX?{" "}
          <Link to="/register" state={{ from }} className="cx-link">
            Create an account
          </Link>
        </>
      }
    >
      <AuthForm formRef={form} onSubmit={submit} error={error} submitLabel="Sign in" busyLabel="Signing in…">
        <Field label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          labelAside={
            config?.email_codes && (
              <Link to="/forgot-password" state={{ from }} className="cx-link text-sm">
                Forgot password?
              </Link>
            )
          }
        />
      </AuthForm>
      <OtherWaysIn config={config} onEmailCode={emailCode} onError={setError} />
    </AuthLayout>
  );
}
