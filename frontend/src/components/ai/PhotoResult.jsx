import { CameraOff } from "lucide-react";
import AddMealButton from "./AddMealButton";
import NutritionGrid from "./NutritionGrid";

export default function PhotoResult({ result }) {
  if (!result.is_food) {
    return (
      <div className="cx-card flex flex-col items-center py-14 text-center">
        <CameraOff size={32} aria-hidden="true" className="cx-muted" />
        <h3 className="mt-4 text-lg font-medium">No food found in this photo</h3>
        <p className="cx-muted mt-1 max-w-sm text-sm">{result.notes || "Try a clear photo taken from above."}</p>
      </div>
    );
  }

  const confidence = Math.round(result.confidence_score * 100);
  return (
    <article className="cx-card animate-fade-up space-y-6">
      <header>
        <h3 className="text-xl font-semibold tracking-tight">{result.dish_name}</h3>
        <p className="cx-muted mt-1 text-sm">
          {result.serving_size_estimate && `${result.serving_size_estimate} · `}
          {confidence}% confident
        </p>
      </header>
      <NutritionGrid estimate={result} />
      {result.notes && <p className="cx-muted text-sm leading-relaxed">{result.notes}</p>}
      {result.detected_ingredients.length > 0 && (
        <div>
          <h4 className="mb-2 text-sm font-medium">Ingredients spotted</h4>
          <ul className="flex flex-wrap gap-2">
            {result.detected_ingredients.map((ingredient, index) => (
              <li key={index} className="cx-chip !px-3 !py-1 !text-xs">
                {ingredient}
              </li>
            ))}
          </ul>
        </div>
      )}
      <AddMealButton name={result.dish_name} estimate={result} suggestedType={result.predicted_meal_category} />
      <p className="cx-muted !mt-3 text-xs">A photo can&apos;t show oil or exact weight. Edit the meal later if you know better.</p>
    </article>
  );
}
