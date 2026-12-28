import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import gsap from "gsap";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const containerRef = useRef(null);

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || !containerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(".cx-register-stagger", {
        opacity: 0,
        y: 10,
        duration: 0.22,
        stagger: 0.035,
        ease: "power3.out",
        clearProps: "transform",
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Client-side validation
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (form.username.length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }

    setSubmitting(true);

    try {
      await register(form.username, form.email, form.password);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : "Registration failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      ref={containerRef}
      className="relative flex min-h-[82vh] items-center justify-center px-4 py-10"
    >
      <div className="w-full max-w-md">
        {/* ── Header ─────────────────────────────────────────────── */}
        <div className="cx-register-stagger mb-8 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary-400">
            CaloriX Onboarding
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-[var(--cx-text-muted)]">
            Start tracking with CaloriX today
          </p>
        </div>

        {/* ── Card ───────────────────────────────────────────────── */}
        <div className="cx-register-stagger cx-card relative overflow-hidden">
          <div
            className="pointer-events-none absolute -left-14 -top-14 h-36 w-36 rounded-full bg-primary-500/10 blur-3xl"
            aria-hidden="true"
          />

          {error && (
            <div
              id="register-error"
              className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
              role="alert"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="relative space-y-5">
            {/* Username */}
            <div className="cx-register-stagger">
              <label
                htmlFor="register-username"
                className="mb-1.5 block text-sm font-medium text-[var(--cx-text-muted)]"
              >
                Username
              </label>
              <input
                id="register-username"
                name="username"
                type="text"
                required
                autoComplete="username"
                placeholder="johndoe"
                value={form.username}
                onChange={handleChange}
                className="cx-input"
              />
            </div>

            {/* Email */}
            <div className="cx-register-stagger">
              <label
                htmlFor="register-email"
                className="mb-1.5 block text-sm font-medium text-[var(--cx-text-muted)]"
              >
                Email address
              </label>
              <input
                id="register-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                className="cx-input"
              />
            </div>

            {/* Password */}
            <div className="cx-register-stagger">
              <label
                htmlFor="register-password"
                className="mb-1.5 block text-sm font-medium text-[var(--cx-text-muted)]"
              >
                Password
              </label>
              <input
                id="register-password"
                name="password"
                type="password"
                required
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={form.password}
                onChange={handleChange}
                className="cx-input"
              />
            </div>

            {/* Confirm password */}
            <div className="cx-register-stagger">
              <label
                htmlFor="register-confirm"
                className="mb-1.5 block text-sm font-medium text-[var(--cx-text-muted)]"
              >
                Confirm password
              </label>
              <input
                id="register-confirm"
                name="confirmPassword"
                type="password"
                required
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={form.confirmPassword}
                onChange={handleChange}
                className="cx-input"
              />
            </div>

            {/* Submit */}
            <div className="cx-register-stagger">
              <button
                id="register-submit"
                type="submit"
                disabled={submitting}
                className="cx-btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#04140e]/30 border-t-[#04140e]" />
                    Creating account…
                  </span>
                ) : (
                  "Create account"
                )}
              </button>
            </div>
          </form>

          {/* ── Footer link ──────────────────────────────────────── */}
          <p className="cx-register-stagger mt-6 text-center text-sm text-[var(--cx-text-muted)]">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-medium text-primary-400 transition-colors hover:text-primary-300"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
