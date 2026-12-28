import { useState } from "react";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  User,
  UtensilsCrossed,
  Sparkles,
  MessageSquareText,
  LogOut,
  ChartBar,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";

export default function MainLayout() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const navLinkClass = (path) =>
    `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${
      location.pathname === path
        ? "bg-primary-500/15 text-primary-400"
        : "text-[var(--cx-text-muted)] hover:bg-[var(--cx-surface-elevated)] hover:text-primary-400"
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-[#1a3027]/80 bg-[#050a08]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          {/* Logo */}
          <Link
            to="/"
            className="group inline-flex items-center gap-2.5 text-xl font-bold tracking-tight font-display transition-opacity hover:opacity-90"
          >
            <span className="relative flex h-7 w-7 items-center justify-center rounded-lg border border-primary-500/35 bg-primary-500/10">
              <span className="h-2.5 w-2.5 rounded-full bg-primary-400 shadow-[0_0_12px_rgba(16,185,129,0.85)]" />
              <span className="absolute inset-0.5 rounded-md border border-accent-400/25" />
            </span>
            <span className="text-[var(--cx-text)]">
              Calori<span className="text-primary-400">X</span>
            </span>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className={navLinkClass("/dashboard")}>
                  <LayoutDashboard size={16} />
                  Dashboard
                </Link>

                <Link to="/meals" className={navLinkClass("/meals")}>
                  <UtensilsCrossed size={16} />
                  Meals
                </Link>

                <Link
                  to="/ai-assistant"
                  className={navLinkClass("/ai-assistant")}
                >
                  <Sparkles size={16} />
                  AI Vision
                </Link>

                <Link to="/ai-chat" className={navLinkClass("/ai-chat")}>
                  <MessageSquareText size={16} />
                  AI Coach
                </Link>

                <Link to="/metrics" className={navLinkClass("/metrics")}>
                  <ChartBar size={16} />
                  Metrics
                </Link>

                <div className="mx-1 h-5 w-px bg-[var(--cx-border)]" />

                <details className="relative">
                  <summary className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--cx-text-muted)] transition-colors hover:bg-[var(--cx-surface-elevated)] hover:text-primary-400 [&::-webkit-details-marker]:hidden">
                    <User size={14} />
                    <span>{user?.username ?? ""}</span>
                    <ChevronDown size={14} />
                  </summary>

                  <div className="absolute right-0 z-20 mt-2 w-40 rounded-2xl border border-[var(--cx-border)] bg-[var(--cx-surface)] shadow-xl">
                    <Link
                      to="/profile"
                      className="flex w-full items-center gap-2 rounded-t-2xl px-3 py-2.5 text-sm font-medium text-[var(--cx-text-muted)] transition-colors hover:bg-[var(--cx-surface-elevated)] hover:text-primary-400"
                    >
                      <User size={16} />
                      Profile
                    </Link>
                    <button
                      id="nav-logout"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-b-2xl px-3 py-2.5 text-sm font-medium text-[var(--cx-text-muted)] transition-colors hover:bg-[var(--cx-surface-elevated)] hover:text-red-400"
                    >
                      <LogOut size={16} />
                      Logout
                    </button>
                  </div>
                </details>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-[var(--cx-text-muted)] transition-colors hover:bg-[var(--cx-surface-elevated)] hover:text-[var(--cx-text)]"
                >
                  Sign in
                </Link>

                <Link
                  to="/register"
                  className="cx-btn-primary !px-4 !py-2 text-sm"
                >
                  Get Started
                </Link>
              </>
            )}
          </nav>

          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden rounded-lg border border-[var(--cx-border)] bg-[var(--cx-surface)] p-2 text-[var(--cx-text)]"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-[var(--cx-border)] bg-[var(--cx-surface)]">
            <div className="flex flex-col p-4 gap-2">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg px-3 py-2 hover:bg-[var(--cx-surface-elevated)]"
                  >
                    Dashboard
                  </Link>

                  <Link
                    to="/meals"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg px-3 py-2 hover:bg-[var(--cx-surface-elevated)]"
                  >
                    Meals
                  </Link>

                  <Link
                    to="/ai-assistant"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg px-3 py-2 hover:bg-[var(--cx-surface-elevated)]"
                  >
                    AI Vision
                  </Link>

                  <Link
                    to="/ai-chat"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg px-3 py-2 hover:bg-[var(--cx-surface-elevated)]"
                  >
                    AI Coach
                  </Link>

                  <Link
                    to="/metrics"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg px-3 py-2 hover:bg-[var(--cx-surface-elevated)]"
                  >
                    Metrics
                  </Link>

                  <div className="my-2 border-t border-[var(--cx-border)]" />

                  <Link
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-[var(--cx-surface-elevated)]"
                  >
                    <User size={16} />
                    Profile
                  </Link>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      handleLogout();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-[var(--cx-surface-elevated)] hover:text-red-400"
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-center font-medium text-[var(--cx-text-muted)] hover:bg-[var(--cx-surface-elevated)] hover:text-[var(--cx-text)]"
                  >
                    Sign in
                  </Link>

                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="cx-btn-primary text-center"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Page Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      {location.pathname !== "/ai-chat" && (
        <footer className="border-t border-[#1a3027]/80 bg-[var(--cx-bg)] py-8">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 text-xs text-[var(--cx-text-muted)] sm:flex-row">
            <div className="flex items-center gap-2 font-display text-sm font-semibold text-[var(--cx-text)]">
              <span className="h-2 w-2 rounded-full bg-primary-400" />
              Calori<span className="text-primary-400">X</span>
            </div>
            <p className="font-mono text-[11px] text-[#8fb19e]/80">
              USDA Foundation + SR Legacy · Gemini 2.5 Flash · FastAPI + React
            </p>
            <p>© {new Date().getFullYear()} CaloriX. All rights reserved.</p>
          </div>
        </footer>
      )}
    </div>
  );
}
