import { Link, useLocation } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import { useAuth } from "../context/AuthContext";

const FIELDS = [
  { name: "username", label: "Username", autoComplete: "username", minLength: 3, maxLength: 100, placeholder: "mona" },
  { name: "email", label: "Email address", type: "email", autoComplete: "email", placeholder: "you@example.com" },
  { name: "password", label: "Password", type: "password", autoComplete: "new-password", minLength: 8, maxLength: 128, hint: "At least 8 characters" },
  { name: "confirm", label: "Confirm password", type: "password", autoComplete: "new-password" },
];

export default function Register() {
  const { register } = useAuth();
  const { state } = useLocation();

  const handleSubmit = async ({ username, email, password, confirm }) => {
    if (password !== confirm) throw new Error("Passwords do not match.");
    await register(username, email, password);
  };

  return (
    <AuthForm
      title="Create your account"
      subtitle="Start tracking with CaloriX today"
      fields={FIELDS}
      submitLabel="Create account"
      busyLabel="Creating account…"
      onSubmit={handleSubmit}
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" state={state} className="font-medium text-primary-400 hover:text-primary-300">
            Sign in
          </Link>
        </>
      }
    />
  );
}
