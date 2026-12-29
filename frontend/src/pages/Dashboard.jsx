import { useCallback } from "react";
import { Link } from "react-router-dom";
import { Camera, MessageSquare, Plus, Target } from "lucide-react";
import { CalorieSummary, MacroSummary } from "../components/meals/DaySummary";
import MealList from "../components/meals/MealList";
import Notice from "../components/ui/Notice";
import { PageLoader } from "../components/ui/Spinner";
import { useAuth } from "../context/AuthContext";
import useLoad from "../hooks/useLoad";
import { formatDay, today } from "../lib/date";
import { errorMessage } from "../lib/errors";
import { formatNumber } from "../lib/nutrition";
import mealService from "../services/mealService";
import profileService from "../services/profileService";

const ACTIONS = [
  { to: "/meals?add", label: "Log a meal", Icon: Plus },
  { to: "/ai-assistant?tab=photo", label: "Scan a photo", Icon: Camera },
  { to: "/ai-chat", label: "Ask the coach", Icon: MessageSquare },
];

async function loadDashboard() {
  const [day, profile] = await Promise.all([
    mealService.getDay(today()),
    profileService.getProfile().catch((err) => {
      if (err.response?.status === 404) return null; // not set up yet
      throw err;
    }),
  ]);
  return { day, profile };
}

function SetupProfile() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="cx-card relative overflow-hidden !p-8 text-center sm:!p-10">
        <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-primary-500/10 blur-3xl" />
        <span className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-500/10 text-primary-400">
          <Target size={32} aria-hidden="true" />
        </span>
        <h1 className="text-3xl font-bold tracking-tight">Set your daily target</h1>
        <p className="cx-muted mx-auto mt-4 max-w-md">
          Tell us your age, height, weight and goal. CaloriX works out how many calories and how much protein, carbs and
          fat to aim for.
        </p>
        <Link to="/profile" className="cx-btn-primary mt-8 !px-8 !py-3">
          Set up profile
        </Link>
        <p className="mt-4 text-sm">
          <Link to="/meals" className="text-primary-400 hover:text-primary-300">
            Or start logging meals without a target
          </Link>
        </p>
      </div>
    </section>
  );
}

function BodyStats({ profile }) {
  const rows = [
    ["Goal", profile.goal],
    ["Weight", `${profile.weight_kg} kg`],
    ["Activity", profile.activity_level],
    ["Burned at rest (BMR)", `${formatNumber(profile.bmr)} kcal`],
    ["Burned per day (TDEE)", `${formatNumber(profile.tdee)} kcal`],
  ];
  return (
    <div className="cx-card">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold tracking-tight">Your profile</h2>
        <Link to="/profile" className="text-sm font-medium text-primary-400 hover:text-primary-300">
          Edit
        </Link>
      </div>
      <dl className="mt-4 divide-y divide-[var(--cx-border)] text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5">
            <dt className="cx-muted">{label}</dt>
            <dd className="text-end font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useLoad(useCallback(loadDashboard, []));

  if (!data) {
    if (loading) return <PageLoader label="Loading your day…" />;
    return (
      <div className="mx-auto w-full max-w-xl px-4 py-20">
        <Notice onRetry={reload}>{errorMessage(error, "Your dashboard could not be loaded.")}</Notice>
      </div>
    );
  }

  const { day, profile } = data;
  if (!profile) return <SetupProfile />;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-primary-400">
            {formatDay(day.summary.date, { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight [overflow-wrap:anywhere]">
            Hello,{" "}
            <span className="bg-gradient-to-r from-primary-400 to-accent-400 bg-clip-text text-transparent">
              {user?.username}
            </span>
          </h1>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex sm:gap-3">
          {ACTIONS.map(({ to, label, Icon }, index) => (
            <Link
              key={to}
              to={to}
              className={`${index === 0 ? "cx-btn-primary" : "cx-btn-ghost"} !flex-col !gap-1 !px-2 text-center !text-xs sm:!flex-row sm:!gap-2 sm:!px-4 sm:!text-sm`}
            >
              <Icon size={16} aria-hidden="true" /> {label}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <CalorieSummary summary={day.summary} title="Today" />
          <MealList meals={day.meals} />
          {day.meals.length === 0 && (
            <div className="cx-card border-dashed py-10 text-center">
              <p className="cx-muted">Nothing logged today yet.</p>
              <Link to="/meals?add" className="cx-btn-ghost mt-4">
                Log your first meal
              </Link>
            </div>
          )}
        </div>
        <div className="space-y-6">
          <MacroSummary summary={day.summary} />
          <BodyStats profile={profile} />
        </div>
      </div>
    </div>
  );
}
