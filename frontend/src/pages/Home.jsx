import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Camera, MessageSquare, Search, Target } from "lucide-react";

export default function Home() {
  const { isAuthenticated, loading } = useAuth();

  return (
    <section className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center overflow-x-clip px-6 py-16 text-center sm:py-24">
      {/* Decorative background blobs */}
      <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2">
        <div className="h-[500px] w-[800px] rounded-full bg-primary-500/5 blur-[120px]" />
      </div>
      <div className="pointer-events-none absolute -left-40 top-40">
        <div className="h-[300px] w-[300px] rounded-full bg-accent-400/5 blur-[100px]" />
      </div>

      {/* Badge */}
      <div className="relative mb-6 inline-flex items-center gap-2 rounded-full border border-primary-500/20 bg-primary-500/10 px-4 py-1.5 text-sm font-medium text-primary-400">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary-500" />
        </span>
        Now in beta
      </div>

      {/* Heading */}
      <h1 className="relative text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
        Track smarter.{" "}
        <span className="bg-gradient-to-r from-primary-400 via-emerald-400 to-accent-400 bg-clip-text text-transparent">
          Live healthier.
        </span>
      </h1>

      {/* Subheading */}
      <p className="relative mt-6 max-w-2xl text-lg leading-relaxed text-[var(--cx-text-muted)] md:text-xl">
        Log meals from 8,000 foods and Egyptian classics like koshari, scan a plate with your camera, and ask an AI
        coach what to eat next. Every number is measured against your own goal.
      </p>

      {/* CTA buttons */}
      <div className="relative mt-10 flex flex-wrap items-center justify-center gap-4">
        {isAuthenticated || loading ? (
          <Link to="/dashboard" className="cx-btn-primary !px-6 !py-3 !text-base">
            Go to Dashboard
          </Link>
        ) : (
          <>
            <Link to="/register" className="cx-btn-primary !px-6 !py-3 !text-base">
              Get Started Free
            </Link>
            <Link to="/login" className="cx-btn-ghost !px-6 !py-3 !text-base">
              Sign in
            </Link>
          </>
        )}
      </div>

      {/* Feature pills */}
      <div className="relative mt-16 flex flex-wrap items-center justify-center gap-3">
        {[
          { label: "8,000 foods", Icon: Search },
          { label: "Photo analysis", Icon: Camera },
          { label: "AI nutrition coach", Icon: MessageSquare },
          { label: "Personal targets", Icon: Target },
        ].map(({ label, Icon }) => (
          <span
            key={label}
            className="flex items-center gap-1.5 rounded-full border border-[var(--cx-border)] bg-[var(--cx-surface)] px-4 py-2 text-sm text-[var(--cx-text-muted)] transition-colors hover:border-primary-500/30 hover:text-primary-400"
          >
            <Icon size={16} aria-hidden="true" /> {label}
          </span>
        ))}
      </div>
    </section>
  );
}
