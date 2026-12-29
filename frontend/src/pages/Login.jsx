import { Link, useLocation } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import { useAuth } from "../context/AuthContext";

const FIELDS = [
  { name: "email", label: "Email address", type: "email", autoComplete: "email", placeholder: "you@example.com" },
  { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
];

export default function Login() {
  const { login } = useAuth();
  const { state } = useLocation();

  // GuestRoute redirects as soon as the user is signed in.
  return (
    <AuthForm
      title="Welcome back"
      subtitle="Sign in to your CaloriX account"
      fields={FIELDS}
      submitLabel="Sign in"
      busyLabel="Signing in…"
      onSubmit={({ email, password }) => login(email, password)}
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link to="/register" state={state} className="font-medium text-primary-400 hover:text-primary-300">
            Create one
          </Link>
        </>
      }
    />
  );
}
