import { Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ChartColumn,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Sparkles,
  User,
  UtensilsCrossed,
  X,
} from "lucide-react";
import ErrorBoundary from "../components/ErrorBoundary";
import Logo from "../components/Logo";
import ServerWaking from "../components/ServerWaking";
import { PageLoader } from "../components/ui/Spinner";
import { useAuth } from "../context/AuthContext";

const NAV = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/meals", label: "Meals", Icon: UtensilsCrossed },
  { to: "/ai-assistant", label: "AI Assistant", Icon: Sparkles },
  { to: "/ai-chat", label: "AI Coach", Icon: MessageSquare },
  { to: "/metrics", label: "Metrics", Icon: ChartColumn },
];
const TITLES = {
  ...Object.fromEntries(NAV.map(({ to, label }) => [to, label])),
  "/profile": "Profile",
  "/login": "Sign in",
  "/register": "Create account",
};

const linkClass = ({ isActive }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors lg:py-2 ${
    isActive
      ? "bg-primary-500/10 text-primary-400"
      : "text-[var(--cx-text-muted)] hover:bg-[var(--cx-surface-elevated)] hover:text-primary-400"
  }`;

function NavItem({ to, label, Icon }) {
  return (
    <NavLink to={to} className={linkClass}>
      <Icon size={16} aria-hidden="true" />
      {label}
    </NavLink>
  );
}

function LogoutButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--cx-text-muted)] transition-colors hover:bg-[var(--cx-surface-elevated)] hover:text-red-400 lg:py-2"
    >
      <LogOut size={16} aria-hidden="true" />
      Sign out
    </button>
  );
}

function UserMenu({ username, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => !ref.current?.contains(event.target) && setOpen(false);
    const closeOnEscape = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--cx-text-muted)] transition-colors hover:bg-[var(--cx-surface-elevated)] hover:text-primary-400"
      >
        <User size={16} aria-hidden="true" />
        <span className="max-w-32 truncate">{username}</span>
        <ChevronDown size={14} aria-hidden="true" className={open ? "rotate-180" : ""} />
      </button>
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="absolute end-0 z-20 mt-2 w-44 rounded-xl border border-[var(--cx-border)] bg-[var(--cx-surface)] p-1.5 shadow-xl"
        >
          <NavItem to="/profile" label="Profile" Icon={User} />
          <LogoutButton onClick={onLogout} />
        </div>
      )}
    </div>
  );
}

function GuestLinks() {
  return (
    <>
      <NavLink to="/login" className={linkClass}>
        Sign in
      </NavLink>
      <Link to="/register" className="cx-btn-primary !px-4 !py-2">
        Get started
      </Link>
    </>
  );
}

export default function MainLayout() {
  const { isAuthenticated, loading, user, logout } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // A new page starts at the top, with the menu closed.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpen(false);
  }
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = TITLES[pathname] ? `${TITLES[pathname]} – CaloriX` : "CaloriX";
  }, [pathname]);

  const signedIn = isAuthenticated || loading;

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-[60] rounded-lg bg-primary-500 px-4 py-2 font-semibold text-primary-950 focus:not-sr-only focus:fixed focus:start-4 focus:top-3"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-[var(--cx-border)] bg-[var(--cx-surface)]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="CaloriX home" className="rounded-lg transition-opacity hover:opacity-80">
            <Logo />
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {signedIn ? (
              <>
                {NAV.map((item) => (
                  <NavItem key={item.to} {...item} />
                ))}
                <div className="mx-2 h-5 w-px bg-[var(--cx-border)]" />
                <UserMenu username={user?.username ?? "Account"} onLogout={logout} />
              </>
            ) : (
              <GuestLinks />
            )}
          </nav>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="cx-icon-btn lg:hidden"
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {menuOpen && (
          <nav
            id="mobile-menu"
            aria-label="Main"
            className="flex max-h-[calc(100dvh-4rem)] flex-col gap-1 overflow-y-auto border-t border-[var(--cx-border)] p-4 lg:hidden"
          >
            {signedIn ? (
              <>
                {NAV.map((item) => (
                  <NavItem key={item.to} {...item} />
                ))}
                <div className="my-2 border-t border-[var(--cx-border)]" />
                <NavItem to="/profile" label="Profile" Icon={User} />
                <LogoutButton onClick={logout} />
              </>
            ) : (
              <GuestLinks />
            )}
          </nav>
        )}
      </header>
      <ServerWaking />

      <main id="main" className="flex flex-1 flex-col">
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>

      {pathname !== "/ai-chat" && (
        <footer className="border-t border-[var(--cx-border)] px-4 py-6 text-center text-sm text-[var(--cx-text-muted)]">
          © {new Date().getFullYear()} CaloriX. Estimates for general wellness, not medical advice.
        </footer>
      )}
    </div>
  );
}
