import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import AuthLayout from "../components/AuthLayout";
import OtherWaysIn from "../components/OtherWaysIn";
import Field from "../components/ui/Field";
import { useAuth } from "../context/AuthContext";
import { useAuthConfig } from "../hooks/useAuthConfig";

export default function Register() {
  const { register } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();
  const config = useAuthConfig();
  const [error, setError] = useState("");
  const from = state?.from;

  // GuestRoute redirects as soon as the user is signed in.
  const submit = async (values) => {
    setError("");
    const challenge = await register(values);
    if (challenge) navigate("/verify", { state: { from, challenge, purpose: "signup" } });
  };

  return (
    <AuthLayout
      title="Create your account"
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" state={{ from }} className="cx-link">
            Sign in
          </Link>
        </>
      }
    >
      <AuthForm onSubmit={submit} error={error} submitLabel="Create account" busyLabel="Creating account…">
        <Field label="Username" name="username" autoComplete="username" minLength={3} maxLength={100} placeholder="mona" required />
        <Field label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        <Field label="Password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} hint="At least 8 characters" required />
      </AuthForm>
      <OtherWaysIn config={config} onError={setError} />
    </AuthLayout>
  );
}
