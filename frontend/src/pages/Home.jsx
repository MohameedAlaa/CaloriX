import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { CalorieSummary } from "../components/meals/DaySummary";
import MealList from "../components/meals/MealList";

/* Example days. The numbers are what CaloriX itself gives for these dishes and portions. */
const EXAMPLE_DAYS = [
  {
    dish: "koshari",
    meals: [
      { id: 90000003, meal_type: "Breakfast", food_name: "Taameya (طعمية)", portion_g: 100, calories: 296, protein: 12.8, carbs: 30.1, fat: 14.9 },
      { id: 90000001, meal_type: "Lunch", food_name: "Koshari (كشري)", portion_g: 400, calories: 635, protein: 20.3, carbs: 101.0, fat: 17.3 },
    ],
  },
  {
    dish: "hawawshi",
    meals: [
      { id: 90000002, meal_type: "Breakfast", food_name: "Foul medames (فول مدمس)", portion_g: 200, calories: 214, protein: 10.1, carbs: 23.5, fat: 9.7 },
      { id: 90000009, meal_type: "Lunch", food_name: "Hawawshi (حواوشي)", portion_g: 250, calories: 657, protein: 34.9, carbs: 65.1, fat: 28.4 },
    ],
  },
  {
    dish: "mahshi",
    meals: [
      { id: 90000020, meal_type: "Breakfast", food_name: "Feteer (فطير)", portion_g: 150, calories: 611, protein: 9.7, carbs: 71.5, fat: 30.9 },
      { id: 90000005, meal_type: "Lunch", food_name: "Mahshi (محشي)", portion_g: 300, calories: 348, protein: 6.1, carbs: 51.8, fat: 13.6 },
    ],
  },
  {
    dish: "bechamel",
    meals: [
      { id: 90000002, meal_type: "Breakfast", food_name: "Foul medames (فول مدمس)", portion_g: 200, calories: 214, protein: 10.1, carbs: 23.5, fat: 9.7 },
      { id: 90000007, meal_type: "Lunch", food_name: "Macarona bechamel (مكرونة بشاميل)", portion_g: 300, calories: 532, protein: 22.2, carbs: 56.4, fat: 24.2 },
    ],
  },
  {
    dish: "fattah",
    meals: [
      { id: 90000003, meal_type: "Breakfast", food_name: "Taameya (طعمية)", portion_g: 100, calories: 296, protein: 12.8, carbs: 30.1, fat: 14.9 },
      { id: 90000008, meal_type: "Lunch", food_name: "Fattah (فتة)", portion_g: 400, calories: 614, protein: 33.9, carbs: 83.4, fat: 15.3 },
    ],
  },
  {
    dish: "molokhia",
    meals: [
      { id: 90000020, meal_type: "Breakfast", food_name: "Feteer (فطير)", portion_g: 150, calories: 611, protein: 9.7, carbs: 71.5, fat: 30.9 },
      { id: 90000004, meal_type: "Lunch", food_name: "Molokhia (ملوخية)", portion_g: 250, calories: 100, protein: 5.1, carbs: 7.6, fat: 6.7 },
    ],
  },
];
const EXAMPLE_TARGET = 2100;
const DAY_MS = 4000;

/* Steps through the example days. Holds still while paused, and for people who ask for less motion. */
function useExampleDay(paused) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % EXAMPLE_DAYS.length), DAY_MS);
    return () => clearInterval(timer);
  }, [paused]);

  return EXAMPLE_DAYS[index];
}

export default function Home() {
  const { isAuthenticated, loading } = useAuth();
  const [paused, setPaused] = useState(false);
  const { dish, meals } = useExampleDay(paused);
  const eaten = meals.reduce((sum, meal) => sum + meal.calories, 0);
  const summary = {
    total_calories: eaten,
    target_calories: EXAMPLE_TARGET,
    remaining_calories: EXAMPLE_TARGET - eaten,
  };

  return (
    <section className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-16">
      <div>
        <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
          Log your{" "}
          <span key={dish} className="cx-swap inline-block text-primary-400">
            {dish}
          </span>
          <br /> and see what&apos;s left for the day
        </h1>

        <p className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--cx-text-muted)]">
          Log meals from 8,000 foods and Egyptian classics like koshari, scan a plate with your camera, and ask an AI
          coach what to eat next. Every number is measured against your own goal.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {isAuthenticated || loading ? (
            <Link to="/dashboard" className="cx-btn-primary !px-6 !py-3 !text-base">
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link to="/register" className="cx-btn-primary !px-6 !py-3 !text-base">
                Get started free
              </Link>
              <Link to="/login" className="cx-btn-ghost !px-6 !py-3 !text-base">
                Sign in
              </Link>
            </>
          )}
        </div>
        <p className="cx-muted mt-4 text-sm">Now in beta</p>
      </div>

      <figure
        aria-label="An example day in CaloriX"
        className="min-w-0 space-y-4"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <CalorieSummary summary={summary} title="An example day" />
        <div key={dish} className="cx-swap space-y-4">
          <MealList meals={meals} />
        </div>
      </figure>
    </section>
  );
}
