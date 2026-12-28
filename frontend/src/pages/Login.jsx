import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import gsap from "gsap";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const containerRef = useRef(null);

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || "/dashboard";

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || !containerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(".cx-auth-stagger", {
        opacity: 0,
        y: 10,
        duration: 0.22,
        stagger: 0.04,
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
    setSubmitting(true);
    setError("");

    try {
      await login(form.email, form.password);
      navigate(from, { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.detail || "Login failed. Please try again.";
      setError(msg);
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
        <div className="cx-auth-stagger mb-8 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary-400">
            CaloriX Ledger
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-[var(--cx-text-muted)]">
            Sign in to your CaloriX account
          </p>
        </div>

        {/* ── Card ───────────────────────────────────────────────── */}
        <div className="cx-auth-stagger cx-card relative overflow-hidden">
          <div
            className="pointer-events-none absolute -right-14 -top-14 h-36 w-36 rounded-full bg-primary-500/10 blur-3xl"
            aria-hidden="true"
          />

          {error && (
            <div
              id="login-error"
              className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
              role="alert"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="relative space-y-5">
            {/* Email */}
            <div className="cx-auth-stagger">
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-sm font-medium text-[var(--cx-text-muted)]"
              >
                Email address
              </label>
              <input
                id="login-email"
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
            <div className="cx-auth-stagger">
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-sm font-medium text-[var(--cx-text-muted)]"
              >
                Password
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={form.password}
                onChange={handleChange}
                className="cx-input"
              />
            </div>

            {/* Submit */}
            <div className="cx-auth-stagger">
              <button
                id="login-submit"
                type="submit"
                disabled={submitting}
                className="cx-btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#04140e]/30 border-t-[#04140e]" />
                    Signing in…
                  </span>
                ) : (
                  "Sign in"
                )}
              </button>
            </div>
          </form>

          {/* ── Footer link ──────────────────────────────────────── */}
          <p className="cx-auth-stagger mt-6 text-center text-sm text-[var(--cx-text-muted)]">
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="font-medium text-primary-400 transition-colors hover:text-primary-300"
            >
              Create one
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
