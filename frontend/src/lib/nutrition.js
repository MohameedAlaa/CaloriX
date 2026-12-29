import { Beef, Droplets, Wheat } from "lucide-react";

export const MEAL_TYPES = ["Breakfast", "Lunch", "Dinner", "Snack"];

/** One color per macro, everywhere in the app (checked for color blindness). */
export const MACROS = [
  { key: "protein", label: "Protein", Icon: Beef, bar: "bg-emerald-500", text: "text-emerald-400" },
  { key: "carbs", label: "Carbs", Icon: Wheat, bar: "bg-blue-500", text: "text-blue-400" },
  { key: "fat", label: "Fat", Icon: Droplets, bar: "bg-amber-600", text: "text-amber-500" },
];

export const round1 = (value) => Math.round(value * 10) / 10;
export const formatNumber = (value) => Math.round(value).toLocaleString("en-US");
export const sum = (items, key) => items.reduce((total, item) => total + item[key], 0);

export function mealTypeForNow() {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) return "Breakfast";
  if (hour >= 11 && hour < 17) return "Lunch";
  if (hour >= 17 && hour < 23) return "Dinner";
  return "Snack";
}
