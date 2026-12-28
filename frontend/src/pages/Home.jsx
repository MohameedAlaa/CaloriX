import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  Camera,
  Database,
  MessageSquareText,
  Activity,
  Sparkles,
  CheckCircle2,
  SlidersHorizontal,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import NutritionOrbCanvas from "../components/NutritionOrbCanvas";

gsap.registerPlugin(ScrollTrigger);

const VERIFIED_METRICS = [
  {
    value: "8,094",
    label: "USDA Foods",
    detail: "Foundation + SR Legacy",
  },
  {
    value: "Gemini 2.5",
    label: "Flash Vision",
    detail: "Photo macro estimation",
  },
  {
    value: "TF-IDF + NN",
    label: "Recommender",
    detail: "Hybrid food matching",
  },
  {
    value: "3 Tools",
    label: "AI Coach Calls",
    detail: "Log, edit & track live",
  },
];

const MACRO_RING_LEGEND = [
  {
    id: "protein",
    label: "Protein",
    pct: "32%",
    grams: "176g",
    kcalPerG: "4 kcal/g",
    dotClass: "bg-primary-400",
    borderActive: "border-primary-400/70 bg-primary-500/15 text-[var(--cx-text)]",
  },
  {
    id: "carbs",
    label: "Carbs",
    pct: "44%",
    grams: "242g",
    kcalPerG: "4 kcal/g",
    dotClass: "bg-accent-400",
    borderActive: "border-accent-400/70 bg-accent-500/15 text-[var(--cx-text)]",
  },
  {
    id: "fats",
    label: "Fats",
    pct: "24%",
    grams: "59g",
    kcalPerG: "9 kcal/g",
    dotClass: "bg-teal-400",
    borderActive: "border-teal-400/70 bg-teal-400/15 text-[var(--cx-text)]",
  },
];

const GOAL_PRESETS = {
  cut: {
    id: "cut",
    label: "Weight Loss",
    delta: "-450 kcal deficit",
    calories: 1950,
    proteinG: 170,
    carbsG: 185,
    fatG: 58,
    proteinPct: 35,
    carbsPct: 38,
    fatPct: 27,
    summary:
      "Elevated protein density to preserve lean tissue while holding a sustainable caloric deficit.",
  },
  maintain: {
    id: "maintain",
    label: "Maintenance",
    delta: "TDEE equilibrium",
    calories: 2400,
    proteinG: 180,
    carbsG: 265,
    fatG: 69,
    proteinPct: 30,
    carbsPct: 44,
    fatPct: 26,
    summary:
      "Balanced daily energy matched to basal metabolic rate and active lifestyle expenditure.",
  },
  bulk: {
    id: "bulk",
    label: "Muscle Gain",
    delta: "+320 kcal surplus",
    calories: 2720,
    proteinG: 195,
    carbsG: 335,
    fatG: 66,
    proteinPct: 29,
    carbsPct: 49,
    fatPct: 22,
    summary:
      "Carb-forward surplus calibrated for training recovery and progressive hypertrophy.",
  },
};

export default function Home() {
  const { isAuthenticated } = useAuth();
  const rootRef = useRef(null);
  const [activeMacro, setActiveMacro] = useState(null);
  const [selectedGoal, setSelectedGoal] = useState("maintain");

  const activeGoalData = GOAL_PRESETS[selectedGoal];
  const activeRingInfo = MACRO_RING_LEGEND.find((m) => m.id === activeMacro);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || !rootRef.current) return;

    const ctx = gsap.context(() => {
      // Hero choreography — crisp, purposeful, finishes under 0.85s
      const heroTl = gsap.timeline({
        defaults: { ease: "power3.out" },
      });

      heroTl
        .from(".cx-hero-eyebrow", {
          opacity: 0,
          y: 12,
          duration: 0.42,
          clearProps: "transform",
        })
        .from(
          ".cx-hero-line",
          {
            yPercent: 105,
            opacity: 0,
            duration: 0.62,
            stagger: 0.09,
            clearProps: "transform",
          },
          "-=0.22"
        )
        .from(
          ".cx-hero-copy",
          {
            opacity: 0,
            y: 14,
            duration: 0.46,
            clearProps: "transform",
          },
          "-=0.32"
        )
        .from(
          ".cx-hero-cta",
          {
            opacity: 0,
            y: 12,
            duration: 0.42,
            stagger: 0.06,
            clearProps: "transform",
          },
          "-=0.28"
        )
        .from(
          ".cx-metric-item",
          {
            opacity: 0,
            y: 16,
            duration: 0.44,
            stagger: 0.065,
            clearProps: "transform",
          },
          "-=0.24"
        )
        .from(
          ".cx-orb-stage",
          {
            opacity: 0,
            scale: 0.95,
            duration: 0.68,
            clearProps: "transform",
          },
          0.12
        );

      // Scroll-triggered reveals for below-the-fold editorial sections
      gsap.utils.toArray(".cx-reveal-block").forEach((block) => {
        gsap.from(block, {
          opacity: 0,
          y: 24,
          duration: 0.56,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: block,
            start: "top 92%",
            once: true,
          },
        });
      });

      gsap.from(".cx-bento-card", {
        opacity: 0,
        y: 26,
        duration: 0.54,
        stagger: 0.09,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: ".cx-bento-grid",
          start: "top 90%",
          once: true,
        },
      });
    }, rootRef);

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="relative overflow-x-clip">
      {/* Architectural ambient grid */}
      <div
        className="cx-grid-bg pointer-events-none absolute inset-x-0 top-0 h-[760px]"
        aria-hidden="true"
      />

      {/* ── SECTION 1: EDITORIAL SPLIT HERO + 3D WEBGL ORB ─────────── */}
      <section className="relative mx-auto max-w-7xl px-6 pb-16 pt-10 lg:pb-24 lg:pt-14">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
          {/* Left editorial column */}
          <div className="lg:col-span-7">
            {/* Eyebrow badge */}
            <div className="cx-hero-eyebrow mb-6 inline-flex items-center gap-2 rounded-full border border-primary-500/25 bg-primary-500/10 px-3.5 py-1.5 text-xs font-medium text-primary-300 sm:gap-2.5 sm:px-4">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary-400" />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] sm:text-[11px] sm:tracking-[0.14em]">
                USDA Dataset · Gemini 2.5 Flash · ML
              </span>
            </div>

            {/* Masked display headline */}
            <h1 className="font-display text-4xl font-extrabold leading-[1.04] tracking-[-0.035em] text-[var(--cx-text)] sm:text-5xl lg:text-[3.9rem]">
              <span className="block overflow-hidden pb-1">
                <span className="cx-hero-line block">Precision nutrition,</span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span className="cx-hero-line block bg-gradient-to-r from-primary-300 via-primary-400 to-accent-400 bg-clip-text text-transparent">
                  engineered by AI.
                </span>
              </span>
            </h1>

            {/* Subtitle */}
            <p className="cx-hero-copy mt-6 max-w-xl text-base leading-relaxed text-[var(--cx-text-muted)] sm:text-lg">
              CaloriX unites{" "}
              <span className="font-medium text-[var(--cx-text)]">
                8,094 curated USDA foods
              </span>
              , Gemini 2.5 Flash meal vision, a hybrid TF-IDF recommender, and a
              tool-calling nutrition coach into one fast daily command center.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="cx-hero-cta cx-btn-primary !px-7 !py-3.5 text-sm sm:text-base"
                >
                  Open Dashboard
                  <ArrowRight size={17} />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="cx-hero-cta cx-btn-primary !px-7 !py-3.5 text-sm sm:text-base"
                  >
                    Get Started Free
                    <ArrowRight size={17} />
                  </Link>
                  <Link
                    to="/login"
                    className="cx-hero-cta cx-btn-ghost !px-6 !py-3.5 text-sm sm:text-base"
                  >
                    Sign in
                  </Link>
                </>
              )}
              <span className="cx-hero-cta ml-1 inline-flex items-center gap-1.5 text-xs text-[var(--cx-text-muted)]">
                <ShieldCheck size={15} className="text-primary-400" />
                JWT-secured personal ledger
              </span>
            </div>

            {/* Verified Architecture Metrics Strip */}
            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {VERIFIED_METRICS.map((item) => (
                <div
                  key={item.label}
                  className="cx-metric-item rounded-xl border border-[var(--cx-border)] bg-[#0b1612]/85 px-3.5 py-3 backdrop-blur-sm"
                >
                  <p className="font-mono text-base font-semibold tracking-tight text-primary-300 sm:text-lg">
                    {item.value}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[var(--cx-text)]">
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[var(--cx-text-muted)]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right interactive Three.js 3D centerpiece */}
          <div className="cx-orb-stage lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl border border-[var(--cx-border)] bg-[#0b1612]/80 p-4 shadow-[0_28px_80px_-28px_rgba(0,0,0,0.9)] backdrop-blur-md">
              {/* Subtle corner telemetry ticks */}
              <div
                className="pointer-events-none absolute left-4 top-4 h-3 w-3 border-l border-t border-primary-400/50"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute right-4 top-4 h-3 w-3 border-r border-t border-primary-400/50"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute bottom-4 left-4 h-3 w-3 border-b border-l border-accent-400/40"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute bottom-4 right-4 h-3 w-3 border-b border-r border-accent-400/40"
                aria-hidden="true"
              />

              {/* Ambient glow behind WebGL scene */}
              <div
                className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-500/15 blur-[80px]"
                aria-hidden="true"
              />

              {/* Top HUD telemetry bar */}
              <div className="relative z-10 flex items-center justify-between px-2 pt-1">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-primary-400 shadow-[0_0_8px_#10b981]" />
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--cx-text-muted)]">
                    Macro Orbital Core
                  </span>
                </div>
                <span className="rounded-md border border-[var(--cx-border)] bg-[#050a08]/80 px-2 py-0.5 font-mono text-[11px] text-primary-300">
                  {activeRingInfo
                    ? `${activeRingInfo.label.toUpperCase()} · ${activeRingInfo.grams}`
                    : "2,200 KCAL"}
                </span>
              </div>

              {/* Three.js WebGL interactive canvas */}
              <div className="relative h-[300px] w-full sm:h-[360px]">
                <NutritionOrbCanvas activeMacro={activeMacro} />
              </div>

              {/* Interactive Macro Ring Selector Pills */}
              <div className="relative z-10 mt-1 grid grid-cols-3 gap-2">
                {MACRO_RING_LEGEND.map((macro) => {
                  const isActive = activeMacro === macro.id;
                  return (
                    <button
                      key={macro.id}
                      type="button"
                      onMouseEnter={() => setActiveMacro(macro.id)}
                      onMouseLeave={() => setActiveMacro(null)}
                      onFocus={() => setActiveMacro(macro.id)}
                      onBlur={() => setActiveMacro(null)}
                      onClick={() =>
                        setActiveMacro((prev) =>
                          prev === macro.id ? null : macro.id
                        )
                      }
                      className={`rounded-xl border px-3 py-2 text-left transition-colors duration-150 ${
                        isActive
                          ? macro.borderActive
                          : "border-[var(--cx-border)] bg-[#050a08]/70 text-[var(--cx-text-muted)] hover:border-[var(--cx-border-strong)]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cx-text)]">
                          <span
                            className={`h-2 w-2 rounded-full ${macro.dotClass}`}
                          />
                          {macro.label}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--cx-text-muted)]">
                          {macro.pct}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-[var(--cx-text-muted)]">
                        {macro.grams} · {macro.kcalPerG}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 2: INTELLIGENCE ENGINES ASYMMETRIC SHOWCASE ─────── */}
      <section className="relative mx-auto max-w-7xl px-6 py-16 lg:py-20">
        <div className="cx-reveal-block mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-primary-400">
              System Architecture
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--cx-text)] sm:text-4xl">
              Four intelligence engines.{" "}
              <span className="text-[var(--cx-text-muted)]">
                One daily rhythm.
              </span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[var(--cx-text-muted)]">
            Every workflow connects directly to FastAPI services, scikit-learn
            models, and Gemini 2.5 Flash — built for speed rather than manual
            spreadsheet logging.
          </p>
        </div>

        {/* Asymmetric 12-column editorial bento grid */}
        <div className="cx-bento-grid grid gap-5 lg:grid-cols-12">
          {/* Card 1 (7 cols): Gemini 2.5 Flash Vision */}
          <article className="cx-bento-card cx-card-interactive relative overflow-hidden lg:col-span-7">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary-500/10 blur-3xl" />
            <div className="relative flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-primary-500/25 bg-primary-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-primary-300">
                  <Camera size={13} />
                  GEMINI 2.5 FLASH VISION
                </span>
                <h3 className="mt-3 font-display text-xl font-bold text-[var(--cx-text)]">
                  Snap a plate. Log verified macros in seconds.
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-[var(--cx-text-muted)]">
                  Upload JPEG, PNG, WebP, or HEIC meal photos to extract dishes,
                  raw ingredients, calories, protein, carbs, fat, and meal
                  category with confidence scoring.
                </p>
              </div>
            </div>

            {/* Authentic product telemetry preview */}
            <div className="relative mt-6 rounded-2xl border border-[var(--cx-border)] bg-[#050a08]/85 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cx-border)] pb-3">
                <div>
                  <p className="text-sm font-semibold text-[var(--cx-text)]">
                    Seared Salmon &amp; Quinoa Bowl
                  </p>
                  <p className="font-mono text-[11px] text-[var(--cx-text-muted)]">
                    POST /api/v1/ai/analyze-image · Dinner · est. 420g
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-primary-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-primary-300">
                    612 kcal
                  </span>
                  <span className="rounded-md border border-[var(--cx-border)] px-2 py-1 font-mono text-[11px] text-[var(--cx-text-muted)]">
                    0.94 conf
                  </span>
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-3 gap-3">
                {[
                  {
                    name: "Protein",
                    val: "42g",
                    pct: "74%",
                    bar: "bg-primary-400",
                  },
                  {
                    name: "Carbs",
                    val: "54g",
                    pct: "66%",
                    bar: "bg-accent-400",
                  },
                  { name: "Fat", val: "21g", pct: "48%", bar: "bg-teal-400" },
                ].map((m) => (
                  <div key={m.name}>
                    <div className="flex justify-between text-xs">
                      <span className="text-[var(--cx-text-muted)]">
                        {m.name}
                      </span>
                      <span className="font-mono font-medium text-[var(--cx-text)]">
                        {m.val}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--cx-surface-elevated)]">
                      <div
                        className={`h-full rounded-full ${m.bar}`}
                        style={{ width: m.pct }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {[
                  "Atlantic salmon",
                  "cooked quinoa",
                  "steamed broccoli",
                  "olive oil drizzle",
                ].map((ing) => (
                  <span
                    key={ing}
                    className="rounded-md border border-[var(--cx-border)] bg-[var(--cx-surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--cx-text-muted)]"
                  >
                    {ing}
                  </span>
                ))}
              </div>
            </div>
          </article>

          {/* Card 2 (5 cols): 8,094 USDA Foods + TF-IDF Recommender */}
          <article className="cx-bento-card cx-card-interactive relative overflow-hidden lg:col-span-5">
            <div className="pointer-events-none absolute -right-12 -bottom-12 h-44 w-44 rounded-full bg-accent-400/10 blur-3xl" />
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-accent-400/30 bg-accent-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-accent-300">
              <Database size={13} />
              USDA + TF-IDF RECOMMENDER
            </span>
            <h3 className="mt-3 font-display text-xl font-bold text-[var(--cx-text)]">
              8,094 USDA foods with hybrid swap discovery.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--cx-text-muted)]">
              Instant autocomplete backed by USDA Foundation &amp; SR Legacy
              records, paired with Euclidean NearestNeighbors + TF-IDF food
              similarity.
            </p>

            <div className="mt-5 space-y-2">
              {[
                {
                  name: "Greek Yogurt, Plain, Nonfat",
                  cat: "Dairy & Egg Products",
                  macros: "59 kcal · 10.2g P",
                  dist: "0.14",
                },
                {
                  name: "Cottage Cheese, Lowfat 1%",
                  cat: "Dairy & Egg Products",
                  macros: "72 kcal · 12.4g P",
                  dist: "0.21",
                },
                {
                  name: "Skyr, Icelandic Strained Yogurt",
                  cat: "Dairy & Egg Products",
                  macros: "63 kcal · 11.0g P",
                  dist: "0.26",
                },
              ].map((food) => (
                <div
                  key={food.name}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--cx-border)] bg-[#050a08]/85 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--cx-text)]">
                      {food.name}
                    </p>
                    <p className="truncate font-mono text-[11px] text-[var(--cx-text-muted)]">
                      {food.macros}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md border border-primary-500/25 bg-primary-500/10 px-2 py-0.5 font-mono text-[10px] text-primary-300">
                    d={food.dist}
                  </span>
                </div>
              ))}
            </div>
          </article>

          {/* Card 3 (5 cols): AI Coach with Tool-Calling */}
          <article className="cx-bento-card cx-card-interactive relative overflow-hidden lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-teal-400/30 bg-teal-400/10 px-2.5 py-1 font-mono text-[11px] font-medium text-teal-300">
              <MessageSquareText size={13} />
              AI COACH · TOOL CALLS
            </span>
            <h3 className="mt-3 font-display text-xl font-bold text-[var(--cx-text)]">
              A coach that reads your ledger and acts on it.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--cx-text-muted)]">
              Grounded in your 7-day intake and targets, CaloriX&apos;s Gemini
              coach invokes real backend tools to log meals, remove entries, or
              update weight mid-conversation.
            </p>

            <div className="mt-5 space-y-2.5 rounded-2xl border border-[var(--cx-border)] bg-[#050a08]/85 p-3.5">
              <div className="rounded-xl bg-[var(--cx-surface-elevated)] px-3 py-2 text-xs text-[var(--cx-text)]">
                &ldquo;Log 200g Greek yogurt for snack and update my weight to
                76.5 kg.&rdquo;
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-md border border-primary-500/30 bg-primary-500/10 px-2 py-1 font-mono text-[11px] text-primary-300">
                  <Terminal size={11} />
                  add_meal()
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-accent-400/30 bg-accent-500/10 px-2 py-1 font-mono text-[11px] text-accent-300">
                  <Terminal size={11} />
                  update_weight()
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-[var(--cx-border)] bg-[var(--cx-surface)] px-2 py-1 font-mono text-[11px] text-[var(--cx-text-muted)]">
                  delete_meal()
                </span>
              </div>
              <p className="flex items-center gap-1.5 text-[11px] text-primary-300">
                <CheckCircle2 size={13} />
                Logged +118 kcal (20g protein) &amp; recalculated TDEE targets.
              </p>
            </div>
          </article>

          {/* Card 4 (7 cols): Metabolic Engine + 300-Tree RF Classifier */}
          <article className="cx-bento-card cx-card-interactive relative overflow-hidden lg:col-span-7">
            <div className="pointer-events-none absolute -left-16 -bottom-16 h-48 w-48 rounded-full bg-primary-500/10 blur-3xl" />
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-primary-500/25 bg-primary-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-primary-300">
              <Activity size={13} />
              METABOLIC ANALYTICS &amp; ML CLASSIFIER
            </span>
            <h3 className="mt-3 font-display text-xl font-bold text-[var(--cx-text)]">
              BMR &amp; TDEE targets synced with 7D / 30D / 90D trends.
            </h3>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--cx-text-muted)]">
              Automatic basal and active expenditure modeling paired with a
              15-feature, 300-tree Random Forest classifier that categorizes
              nutritional profiles into Breakfast, Lunch, Dinner, or Snack.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--cx-border)] bg-[#050a08]/85 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono uppercase tracking-wider text-[var(--cx-text-muted)]">
                    7-Day Adherence
                  </span>
                  <span className="font-mono font-semibold text-primary-300">
                    92% on target
                  </span>
                </div>
                <div className="mt-4 flex h-16 items-end gap-2">
                  {[72, 88, 95, 84, 98, 91, 86].map((h, i) => (
                    <div
                      key={i}
                      className="flex h-full flex-1 flex-col items-center justify-end"
                    >
                      <div
                        className={`w-full rounded-t-md ${
                          i === 4
                            ? "bg-gradient-to-t from-accent-500/85 to-accent-300"
                            : "bg-gradient-to-t from-primary-600/80 to-primary-400"
                        }`}
                        style={{ height: `${h}%` }}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex justify-between font-mono text-[10px] text-[var(--cx-text-muted)]">
                  <span>MON</span>
                  <span>TUE</span>
                  <span>WED</span>
                  <span>THU</span>
                  <span>FRI</span>
                  <span>SAT</span>
                  <span>SUN</span>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-[var(--cx-border)] bg-[#050a08]/85 p-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cx-text-muted)]">
                    Meal-Type Pipeline
                  </p>
                  <p className="mt-1.5 text-sm font-semibold text-[var(--cx-text)]">
                    RandomForestClassifier (300 trees)
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--cx-text-muted)]">
                    15 features — serving, macros, 8 derived density &amp; ratio
                    metrics, plus category metadata.
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {["Breakfast", "Lunch", "Dinner", "Snack"].map((cls) => (
                    <span
                      key={cls}
                      className="rounded-md border border-[var(--cx-border)] bg-[var(--cx-surface)] px-2 py-0.5 font-mono text-[11px] text-primary-300"
                    >
                      {cls}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* ── SECTION 3: INTERACTIVE MACRO SPLIT SIMULATOR ────────────── */}
      <section className="relative mx-auto max-w-7xl px-6 py-12 lg:py-16">
        <div className="cx-reveal-block overflow-hidden rounded-3xl border border-[var(--cx-border)] bg-[#0b1612]/90 p-6 sm:p-8 lg:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.16em] text-accent-400">
                <SlidersHorizontal size={14} />
                Interactive Target Preview
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--cx-text)] sm:text-3xl">
                Calibrate macros to your physiology.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--cx-text-muted)]">
                Switch tracks below to preview how CaloriX translates your goal
                into daily calorie budgets and macro splits.
              </p>

              {/* Goal toggle buttons */}
              <div className="mt-6 flex flex-wrap gap-2">
                {Object.values(GOAL_PRESETS).map((preset) => {
                  const active = selectedGoal === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedGoal(preset.id)}
                      className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors duration-150 ${
                        active
                          ? "border-primary-400 bg-primary-500/15 text-primary-300"
                          : "border-[var(--cx-border)] bg-[#050a08]/70 text-[var(--cx-text-muted)] hover:border-[var(--cx-border-strong)] hover:text-[var(--cx-text)]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[var(--cx-border)] bg-[#050a08]/90 p-5 sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--cx-border)] pb-4">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cx-text-muted)]">
                      {activeGoalData.label} · {activeGoalData.delta}
                    </p>
                    <p className="mt-1 font-display text-3xl font-extrabold text-[var(--cx-text)]">
                      {activeGoalData.calories.toLocaleString()}{" "}
                      <span className="font-mono text-sm font-normal text-[var(--cx-text-muted)]">
                        kcal / day
                      </span>
                    </p>
                  </div>
                  <span className="rounded-lg border border-primary-500/25 bg-primary-500/10 px-3 py-1 font-mono text-xs text-primary-300">
                    4 / 4 / 9 kcal/g
                  </span>
                </div>

                {/* Stacked macro bar */}
                <div className="mt-5 flex h-3 w-full overflow-hidden rounded-full bg-[var(--cx-surface-elevated)]">
                  <div
                    className="h-full bg-primary-400 transition-[width] duration-300 ease-out"
                    style={{ width: `${activeGoalData.proteinPct}%` }}
                  />
                  <div
                    className="h-full bg-accent-400 transition-[width] duration-300 ease-out"
                    style={{ width: `${activeGoalData.carbsPct}%` }}
                  />
                  <div
                    className="h-full bg-teal-400 transition-[width] duration-300 ease-out"
                    style={{ width: `${activeGoalData.fatPct}%` }}
                  />
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-[var(--cx-border)] bg-[#0b1612]/80 p-3">
                    <p className="flex items-center gap-1.5 text-xs text-[var(--cx-text-muted)]">
                      <span className="h-2 w-2 rounded-full bg-primary-400" />
                      Protein
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-[var(--cx-text)]">
                      {activeGoalData.proteinG}g
                    </p>
                    <p className="font-mono text-[11px] text-primary-300">
                      {activeGoalData.proteinPct}% energy
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--cx-border)] bg-[#0b1612]/80 p-3">
                    <p className="flex items-center gap-1.5 text-xs text-[var(--cx-text-muted)]">
                      <span className="h-2 w-2 rounded-full bg-accent-400" />
                      Carbs
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-[var(--cx-text)]">
                      {activeGoalData.carbsG}g
                    </p>
                    <p className="font-mono text-[11px] text-accent-300">
                      {activeGoalData.carbsPct}% energy
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--cx-border)] bg-[#0b1612]/80 p-3">
                    <p className="flex items-center gap-1.5 text-xs text-[var(--cx-text-muted)]">
                      <span className="h-2 w-2 rounded-full bg-teal-400" />
                      Fats
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-[var(--cx-text)]">
                      {activeGoalData.fatG}g
                    </p>
                    <p className="font-mono text-[11px] text-teal-300">
                      {activeGoalData.fatPct}% energy
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-[var(--cx-text-muted)]">
                  {activeGoalData.summary}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 4: EDITORIAL CLOSING CTA ────────────────────────── */}
      <section className="relative mx-auto max-w-7xl px-6 pb-20 pt-6">
        <div className="cx-reveal-block relative overflow-hidden rounded-3xl border border-primary-500/25 bg-gradient-to-br from-[var(--cx-surface)] via-[#0c1d16] to-[var(--cx-bg)] px-6 py-12 text-center sm:px-12">
          <div
            className="pointer-events-none absolute left-1/2 top-0 h-48 w-96 -translate-x-1/2 rounded-full bg-primary-500/15 blur-[90px]"
            aria-hidden="true"
          />
          <span className="relative inline-flex items-center gap-1.5 rounded-full border border-primary-500/30 bg-primary-500/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-primary-300">
            <Sparkles size={12} />
            Ready to calibrate your intake
          </span>
          <h2 className="relative mx-auto mt-4 max-w-2xl font-display text-3xl font-extrabold tracking-tight text-[var(--cx-text)] sm:text-4xl">
            Track smarter. Live healthier.
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[var(--cx-text-muted)] sm:text-base">
            Create your profile in under a minute to calculate your BMR, TDEE,
            and daily macro targets, then log meals via search, photo, or AI
            coach.
          </p>
          <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3.5">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="cx-btn-primary !px-8 !py-3.5 text-sm sm:text-base"
              >
                Go to Dashboard
                <ArrowRight size={17} />
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="cx-btn-primary !px-8 !py-3.5 text-sm sm:text-base"
                >
                  Create Free Account
                  <ArrowRight size={17} />
                </Link>
                <Link
                  to="/login"
                  className="cx-btn-ghost !px-7 !py-3.5 text-sm sm:text-base"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
