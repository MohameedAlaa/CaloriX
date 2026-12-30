import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Camera, ChefHat } from "lucide-react";
import IngredientInput from "../components/ai/IngredientInput";
import MealSuggestionCard from "../components/ai/MealSuggestionCard";
import PhotoPicker from "../components/ai/PhotoPicker";
import PhotoResult from "../components/ai/PhotoResult";
import Notice from "../components/ui/Notice";
import { errorMessage } from "../lib/errors";
import aiService from "../services/aiService";

/** State of one AI request: { data, error, loading, run }. */
function useAIRequest(request) {
  const [state, setState] = useState({ data: null, error: "", loading: false });
  const run = async (...args) => {
    setState({ data: null, error: "", loading: true });
    try {
      setState({ data: await request(...args), error: "", loading: false });
    } catch (err) {
      setState({ data: null, error: errorMessage(err), loading: false });
    }
  };
  return { ...state, run };
}

function Skeleton() {
  return (
    <div role="status" aria-label="Waiting for the AI" className="cx-card animate-pulse space-y-5">
      <div className="h-6 w-1/2 rounded bg-[var(--cx-surface-elevated)]" />
      <div className="h-4 w-4/5 rounded bg-[var(--cx-surface-elevated)]" />
      <div className="h-20 rounded-lg bg-[var(--cx-surface-elevated)]" />
      <div className="h-4 w-2/3 rounded bg-[var(--cx-surface-elevated)]" />
    </div>
  );
}

function Empty({ Icon, title, children }) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--cx-border)] p-10 text-center">
      <span className="mb-4 rounded-full bg-[var(--cx-surface-elevated)] p-4 text-primary-400/70">
        <Icon size={28} aria-hidden="true" />
      </span>
      <h3 className="text-lg font-medium">{title}</h3>
      <p className="cx-muted mt-1 max-w-sm text-sm">{children}</p>
    </div>
  );
}

const TABS = [
  { key: "kitchen", label: "Meal ideas", Icon: ChefHat },
  { key: "photo", label: "Photo analysis", Icon: Camera },
];

export default function AIAssistant() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "photo" ? "photo" : "kitchen";
  const ideas = useAIRequest(aiService.suggestMeals);
  const photo = useAIRequest(aiService.analyzeImage);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-semibold tracking-tight">AI assistant</h1>
      <p className="cx-muted mt-1">Get meal ideas from what you have, or estimate a meal from a photo.</p>

      <div role="tablist" aria-label="Tools" className="mb-6 mt-6 flex border-b border-[var(--cx-border)]">
        {TABS.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`tab-${key}`}
            aria-selected={tab === key}
            aria-controls={`panel-${key}`}
            onClick={() => setParams({ tab: key }, { replace: true })}
            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
              tab === key
                ? "border-primary-500 text-primary-400"
                : "border-transparent text-[var(--cx-text-muted)] hover:border-[var(--cx-border-hover)] hover:text-[var(--cx-text)]"
            }`}
          >
            <Icon size={18} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {/* Both panels stay mounted so that switching tabs keeps their results. */}
      <div role="tabpanel" id="panel-kitchen" aria-labelledby="tab-kitchen" hidden={tab !== "kitchen"}>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5">
          <div className="cx-card lg:sticky lg:top-24 lg:col-span-2">
            <h2 className="mb-1 text-lg font-semibold">What&apos;s in your kitchen?</h2>
            <p className="cx-muted mb-5 text-sm">Ideas are fitted to what is left of your targets today.</p>
            <IngredientInput onSubmit={ideas.run} loading={ideas.loading} />
          </div>
          <div className="space-y-6 lg:col-span-3" aria-live="polite">
            <Notice>{ideas.error}</Notice>
            {ideas.loading && <Skeleton />}
            {ideas.data?.suggestions.map((suggestion, index) => (
              <MealSuggestionCard key={index} suggestion={suggestion} />
            ))}
            {!ideas.data && !ideas.loading && !ideas.error && (
              <Empty Icon={ChefHat} title="Ready to cook?">
                Add a few ingredients and get meals with their calories, macros and steps.
              </Empty>
            )}
          </div>
        </div>
      </div>

      <div role="tabpanel" id="panel-photo" aria-labelledby="tab-photo" hidden={tab !== "photo"}>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5">
          <div className="cx-card lg:sticky lg:top-24 lg:col-span-2">
            <h2 className="mb-1 text-lg font-semibold">Analyze a photo</h2>
            <p className="cx-muted mb-5 text-sm">One plate per photo works best.</p>
            <PhotoPicker onAnalyze={photo.run} loading={photo.loading} />
          </div>
          <div className="space-y-6 lg:col-span-3" aria-live="polite">
            <Notice>{photo.error}</Notice>
            {photo.loading && <Skeleton />}
            {photo.data && <PhotoResult result={photo.data} />}
            {!photo.data && !photo.loading && !photo.error && (
              <Empty Icon={Camera} title="Your estimate appears here">
                You get calories, macros and the ingredients the AI can see.
              </Empty>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
