import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { CalorieSummary, MacroSummary } from "../components/meals/DaySummary";
import MealForm from "../components/meals/MealForm";
import MealList from "../components/meals/MealList";
import Notice from "../components/ui/Notice";
import { PageLoader } from "../components/ui/Spinner";
import { useToast } from "../components/ui/Toast";
import useLoad from "../hooks/useLoad";
import { addDays, dayLabel, today } from "../lib/date";
import { errorMessage } from "../lib/errors";
import mealService from "../services/mealService";

export default function MealTracker() {
  const [params] = useSearchParams();
  const toast = useToast();
  const [day, setDay] = useState(today);
  const [editing, setEditing] = useState(params.has("add") ? "new" : null); // "new", a meal, or null
  const [actionError, setActionError] = useState("");
  const formRef = useRef(null);

  const { data, error, loading, reload } = useLoad(useCallback(() => mealService.getDay(day), [day]));
  const isCurrent = data?.summary.date === day;

  useEffect(() => {
    if (editing) formRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [editing]);

  const changeDay = (value) => {
    if (!value) return; // the date input was cleared
    setDay(value);
    setEditing(null);
    setActionError("");
  };

  const handleSaved = (name) => {
    toast(`${name} saved`);
    setEditing(null);
    reload();
  };

  const handleDelete = async (meal) => {
    setActionError("");
    try {
      await mealService.deleteMeal(meal.id);
    } catch (err) {
      setActionError(errorMessage(err, "The meal could not be deleted."));
      return;
    }
    if (editing?.id === meal.id) setEditing(null);
    reload();

    const undo = async () => {
      try {
        await mealService.addMeal(meal); // the API ignores the old id
        reload();
      } catch (err) {
        setActionError(errorMessage(err, "The meal could not be restored."));
      }
    };
    toast(`${meal.food_name} deleted`, { label: "Undo", onClick: undo });
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Meal tracker</h1>
          <p className="cx-muted mt-1">Log your food and track your daily nutrition.</p>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => changeDay(addDays(day, -1))} className="cx-icon-btn" aria-label="Previous day">
            <ChevronLeft size={20} />
          </button>
          <input
            type="date"
            aria-label="Day"
            value={day}
            onChange={(event) => changeDay(event.target.value)}
            className="cx-input !w-auto flex-1 font-medium"
          />
          <button type="button" onClick={() => changeDay(addDays(day, 1))} className="cx-icon-btn" aria-label="Next day">
            <ChevronRight size={20} />
          </button>
          {day !== today() && (
            <button type="button" onClick={() => changeDay(today())} className="cx-btn-ghost ms-1 !px-3">
              Today
            </button>
          )}
        </div>
      </div>

      <Notice className="mb-6">{actionError}</Notice>
      {error && (
        <Notice onRetry={reload} className="mb-6">
          {errorMessage(error, "Your meals could not be loaded.")}
        </Notice>
      )}

      {!isCurrent && loading && <PageLoader label="Loading meals…" />}
      {isCurrent && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3 lg:gap-8" aria-busy={loading}>
          <aside className="space-y-6 lg:order-last">
            <CalorieSummary summary={data.summary} />
            <MacroSummary summary={data.summary} />
          </aside>

          <div className="space-y-6 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold tracking-tight">{dayLabel(day)}</h2>
              {!editing && (
                <button type="button" onClick={() => setEditing("new")} className="cx-btn-primary !px-4 !py-2">
                  <Plus size={16} aria-hidden="true" /> Add meal
                </button>
              )}
            </div>

            {editing && (
              <div ref={formRef} className="scroll-mt-20">
                <MealForm
                  key={editing.id ?? "new"}
                  day={day}
                  meal={editing === "new" ? null : editing}
                  onSaved={handleSaved}
                  onCancel={() => setEditing(null)}
                />
              </div>
            )}

            <MealList meals={data.meals} onEdit={setEditing} onDelete={handleDelete} />
            {data.meals.length === 0 && !editing && (
              <div className="cx-card border-dashed py-12 text-center">
                <p className="cx-muted">Nothing logged for this day yet.</p>
                <button type="button" onClick={() => setEditing("new")} className="cx-btn-ghost mt-4">
                  Add your first meal
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
