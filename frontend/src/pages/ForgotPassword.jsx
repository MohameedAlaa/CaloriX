import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import AuthLayout from "../components/AuthLayout";
import Field from "../components/ui/Field";
import { useAuth } from "../context/AuthContext";
import authService from "../services/authService";

/** Also reached from the profile page by people who have no password yet. */
export default function ForgotPassword() {
  const { isAuthenticated } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();

  const submit = async ({ email }) => {
    const challenge = await authService.requestCode(email, "reset");
    navigate("/verify", { state: { from: state?.from, challenge, purpose: "reset" } });
  };

  return (
    <AuthLayout
      title={isAuthenticated ? "Set a password" : "Reset your password"}
      subtitle="We'll email you a code, then you choose a new password."
      footer={
        <Link to={isAuthenticated ? "/profile" : "/login"} state={{ from: state?.from }} className="cx-link">
          {isAuthenticated ? "Back to your profile" : "Back to sign in"}
        </Link>
      }
    >
      <AuthForm onSubmit={submit} submitLabel="Email me a code" busyLabel="Sending…">
        <Field label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" defaultValue={state?.email} required />
      </AuthForm>
    </AuthLayout>
  );
}
