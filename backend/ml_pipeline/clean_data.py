"""Turn the raw USDA export into the table the app serves.

    python -m ml_pipeline.clean_data

What was wrong with the raw file and what this does about it:

* Energy was exported from two different USDA nutrients: 58% of rows hold
  kilojoules, the rest kilocalories, all under one "calories" column. Each row
  is compared with the energy implied by its own macros and converted when it
  is clearly in kJ.
* Nutrients are per 100 g while `serving_size_g` is a separate household
  portion; the old derived columns divided one by the other. They are dropped
  and the 100 g basis is made explicit in the column names.
* Some USDA Foundation rows have no macro analysis at all (0/0/0 olive oil,
  bread, pasta...). A tracker must not say olive oil has 0 kcal, so they go.
* `meal_type` was machine-made (every cheeseburger is "Breakfast"), while
  `cuisine` and the dietary flags were constant placeholders. All dropped.

USDA has no Egyptian home cooking, so those dishes are added from
`data/egyptian_dishes.json`: typical recipes whose nutrition is the sum of the
USDA ingredients divided by the cooked weight. They are estimates.
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd

HERE = Path(__file__).parent
RAW = HERE / "data" / "usda_raw.csv"
POPULAR = HERE / "data" / "popular_foods.csv"
DISHES = HERE / "data" / "egyptian_dishes.json"
OUT = HERE.parent / "app" / "ml" / "foods.csv"

KJ_PER_KCAL = 4.184

EGYPTIAN = "Egyptian Dishes"
FIRST_DISH_ID = 90_000_001  # far above USDA ids; append new dishes at the end of the file

FOOD_GROUPS = {
    "Beef Products": "Meat",
    "Pork Products": "Meat",
    "Lamb, Veal, and Game Products": "Meat",
    "Sausages and Luncheon Meats": "Meat",
    "Poultry Products": "Poultry",
    "Finfish and Shellfish Products": "Fish & Seafood",
    "Dairy and Egg Products": "Dairy & Eggs",
    "Vegetables and Vegetable Products": "Vegetables",
    "Fruits and Fruit Juices": "Fruits",
    "Legumes and Legume Products": "Legumes",
    "Nut and Seed Products": "Nuts & Seeds",
    "Cereal Grains and Pasta": "Grains & Pasta",
    "Breakfast Cereals": "Breakfast Cereals",
    "Baked Products": "Bakery",
    "Sweets": "Sweets",
    "Snacks": "Snacks",
    "Beverages": "Beverages",
    "Fats and Oils": "Fats & Oils",
    "Soups, Sauces, and Gravies": "Soups & Sauces",
    "Spices and Herbs": "Spices & Herbs",
    "Fast Foods": "Prepared Meals",
    "Restaurant Foods": "Prepared Meals",
    "Meals, Entrees, and Side Dishes": "Prepared Meals",
    "Baby Foods": "Baby Food",
    "American Indian/Alaska Native Foods": "Traditional Foods",
}

# The raw portion is often a container: 339 g of honey, a quart of milk, a whole
# pizza. A portion above the limit is replaced by a typical one.
PORTION_LIMITS = {  # category: (limit, typical)
    "Fats and Oils": (30, 14),
    "Spices and Herbs": (10, 5),
    "Nut and Seed Products": (60, 30),
    "Sweets": (110, 40),
    "Snacks": (100, 30),
    "Baked Products": (160, 60),
    "Beverages": (400, 250),
    "Soups, Sauces, and Gravies": (260, 250),
}
DEFAULT_LIMIT = (300, 150)

# Genuinely (almost) energy-free foods, which legitimately have no macros.
ENERGY_FREE = r"\bwater\b|club soda|\bsalt\b|baking soda|\btea\b|\bcoffee\b|stevia"


def clean(raw: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    df = raw.copy()
    df["food_name"] = (
        df["food_name"]
        .str.replace(r"\s*\(Includes foods for USDA's Food Distribution Program\)", "", regex=True)
        .str.replace(r"\s+", " ", regex=True)
        .str.strip()
    )
    name = df["food_name"].str.lower()
    protein, carbs, fat = df["protein_g"], df["carbs_g"], df["fat_g"]

    # ── Energy implied by the row's own composition ──────────────────
    unexplained = (100 - df["water_g"] - protein - carbs - fat).clip(lower=0)
    alcoholic = name.str.contains(
        r"alcoholic bev|hard cider|vanilla extract|\bwine\b|\bbeer\b|liqueur"
    ) & df["category"].isin(["Beverages", "Sweets"])
    atwater = 4 * protein + 4 * carbs + 9 * fat + np.where(alcoholic, 7 * unexplained, 0)

    # ── Unit detection: which reading of the number is closer? ───────
    def distance(energy):
        return np.abs(np.log((energy + 3) / (atwater + 3)))

    in_kj = distance(df["calories"] / KJ_PER_KCAL) < distance(df["calories"])
    kcal = pd.Series(np.where(in_kj, df["calories"] / KJ_PER_KCAL, df["calories"]), df.index)

    # ── Rows whose macros were never analysed ────────────────────────
    energy_free = name.str.contains(ENERGY_FREE) | (
        (df["category"] == "Beverages") & (df["water_g"] > 97)
    )
    has_energy_gap = (df["calories"] == 0) & (unexplained > 3) & ~energy_free
    dry_basis = name.str.contains("0% moisture", regex=False)
    drop = has_energy_gap | dry_basis

    # Complete macros but energy missing (e.g. stick butter): use Atwater.
    fill = (df["calories"] == 0) & (atwater > 20) & ~drop & ~energy_free
    kcal = kcal.where(~fill, atwater)

    out = pd.DataFrame(
        {
            "food_id": df["food_id"].astype(int),
            "food_name": df["food_name"],
            "category": df["category"],
            "food_group": df["category"].map(FOOD_GROUPS),
            "kcal_100g": kcal.round(1),
            "protein_100g": protein.round(2),
            "carbs_100g": carbs.round(2),
            "fat_100g": fat.round(2),
            "fiber_100g": df["fiber_g"].round(2),
            "sugar_100g": df["sugar_g"].round(2),
            "sodium_mg_100g": df["sodium_mg"].round(1),
            "serving_size_g": typical_portions(df),
            "popular": 0,
        }
    )
    out = out[~drop].drop_duplicates("food_name").sort_values("food_id").reset_index(drop=True)

    if out["food_group"].isna().any():
        raise ValueError("Unmapped USDA category")
    # Pure fat is ~900 kcal/100 g: anything above is a unit error.
    if (out["kcal_100g"] > 905).any():
        raise ValueError("Impossible energy density left in the data")

    report = {
        "raw_rows": int(len(df)),
        "converted_from_kj": int(in_kj.sum()),
        "energy_filled_from_macros": int(fill.sum()),
        "dropped_without_macros": int(drop.sum()),
        "clean_rows": int(len(out)),
        "mean_kcal_100g_before": round(float(df["calories"].mean()), 1),
        "mean_kcal_100g_after": round(float(out["kcal_100g"].mean()), 1),
    }
    return out, report


def typical_portions(df: pd.DataFrame) -> pd.Series:
    limits = df["category"].map(lambda c: PORTION_LIMITS.get(c, DEFAULT_LIMIT))
    limits = limits.where(
        ~df["food_name"].str.startswith("Cheese"), pd.Series([(60, 30)] * len(df))
    )
    portion = df["serving_size_g"].round(1)
    return portion.where(portion.between(1, limits.str[0]), limits.str[1].astype(float))


def mark_popular(foods: pd.DataFrame) -> None:
    """Flag the foods that search should offer first, with a checked portion."""
    popular = pd.read_csv(POPULAR).set_index("food_name")["serving_size_g"]
    if missing := set(popular.index) - set(foods["food_name"]):
        raise ValueError(f"Popular foods not in the table: {sorted(missing)}")
    chosen = foods["food_name"].isin(popular.index)
    foods.loc[chosen, "popular"] = 1
    foods.loc[chosen, "serving_size_g"] = foods.loc[chosen, "food_name"].map(popular).astype(float)


def egyptian_dishes(foods: pd.DataFrame) -> pd.DataFrame:
    """Per-100 g nutrition of each dish, computed from its ingredients."""
    by_name = foods.set_index("food_name")
    nutrients = [c for c in foods.columns if c.endswith("_100g")]
    rows = []
    for number, dish in enumerate(json.loads(DISHES.read_text(encoding="utf-8"))):
        grams = pd.Series(dish["ingredients_g"], dtype=float)
        totals = by_name.loc[grams.index, nutrients].mul(grams / 100, axis=0).sum()
        rows.append(
            {
                "food_id": FIRST_DISH_ID + number,
                "food_name": dish["name"],
                "category": EGYPTIAN,
                "food_group": EGYPTIAN,
                **(totals / dish["cooked_g"] * 100).round(2),
                "serving_size_g": float(dish["serving_g"]),
                "popular": 1,
            }
        )
    return pd.DataFrame(rows, columns=foods.columns)


def main() -> dict:
    foods, report = clean(pd.read_csv(RAW))
    mark_popular(foods)
    dishes = egyptian_dishes(foods)
    foods = pd.concat([foods, dishes], ignore_index=True)
    report["egyptian_dishes"] = len(dishes)
    foods.to_csv(OUT, index=False)
    for key, value in report.items():
        print(f"{key:28} {value}")
    print(f"wrote {OUT}")
    return report


if __name__ == "__main__":
    main()
