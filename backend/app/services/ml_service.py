"""Food search, food-group prediction and similar-food recommendations.

Works on the cleaned USDA table and two small scikit-learn artifacts produced
by `ml_pipeline`. All nutrients are per 100 g and all energy is in kcal.
"""

import csv
import logging
from dataclasses import asdict, dataclass
from functools import lru_cache
from pathlib import Path

import joblib
import numpy as np
import scipy.sparse as sp

from app.ml.features import energy_shares, nutrition_vector
from app.ml.text import model_text, tokenize

logger = logging.getLogger(__name__)

ML_DIR = Path(__file__).parent.parent / "ml"

# Recommendation blend: what it is called vs. what is in it.
TEXT_WEIGHT = 0.5
NUTRITION_WEIGHT = 0.5
NUTRITION_SCALE = 0.35
SHARES_WEIGHT = 1.5  # must match ml_pipeline.train

# Rarely what someone logging a meal is looking for, so ranked lower.
_NICHE_GROUPS = {"Baby Food": 3.0, "Traditional Foods": 2.0, "Prepared Meals": 0.6}

# Someone typing "egg" wants a whole egg, not powdered egg substitute. Applied
# only when the user did not type the word themselves.
_PLAIN_WORDS = {
    word: 0.5
    for word in [
        "whole",
        "cooked",
        "boiled",
        "plain",
        "fresh",
        "regular",
        "roasted",
        "grilled",
        "brewed",
        "white",
        "with",
        "skin",
        "commercially",
        "prepared",
        "fluid",
        "all",
        "common",
        "enriched",
        "salad",
    ]
} | {
    word: -1.2
    for word in [
        "powder",
        "dried",
        "dry",
        "dehydrated",
        "mix",
        "substitute",
        "imitation",
        "flour",
        "bran",
        "canned",
        "frozen",
        "salt",
        "sodium",
        "low",
        "reduced",
        "nonfat",
        "uncooked",
        "unheated",
        "breaded",
        "cracker",
        "sheep",
        "goat",
        "instant",
        "bake",
        "cake",
        "babyfood",
        "candied",
        "sprouted",
        "noodle",
        "sprout",
        "freeze",
        "human",
        "buffalo",
        "filled",
        "glutinous",
        "imported",
        "variety",
        "unspecified",
    ]
}

# People log these after cooking. 100 g of raw rice has almost three times the
# calories of cooked rice, so offering the raw one first would mislead them.
_EATEN_COOKED = {"Meat", "Poultry", "Fish & Seafood", "Grains & Pasta", "Legumes"}
_RAW_PENALTY = 1.2

# USDA calls these something else.
_EVERYDAY_NAMES = {
    "fries": "french fried potato",
    "chips": "potato chips",
    "oatmeal": "oats",
    "coke": "cola",
    "pepsi": "cola",
    "burger": "hamburger",
}

# For the everyday foods picked by hand in ml_pipeline/data/popular_foods.csv.
_POPULAR_BONUS = 4.0

# Below this the prediction is a guess and is reported as unknown.
MIN_CONFIDENCE = 0.35


@dataclass(frozen=True, slots=True)
class Food:
    food_id: int
    food_name: str
    category: str  # food group shown to users
    calories: float
    protein_g: float
    carbs_g: float
    fat_g: float
    fiber_g: float
    sugar_g: float
    sodium_mg: float
    serving_size_g: float


def _load_foods() -> list[Food]:
    with open(ML_DIR / "foods.csv", encoding="utf-8", newline="") as f:
        return [
            Food(
                food_id=int(row["food_id"]),
                food_name=row["food_name"],
                category=row["food_group"],
                calories=float(row["kcal_100g"]),
                protein_g=float(row["protein_100g"]),
                carbs_g=float(row["carbs_100g"]),
                fat_g=float(row["fat_100g"]),
                fiber_g=float(row["fiber_100g"]),
                sugar_g=float(row["sugar_100g"]),
                sodium_mg=float(row["sodium_mg_100g"]),
                serving_size_g=float(row["serving_size_g"]),
            )
            for row in csv.DictReader(f)
        ]


def _load_popular() -> frozenset[int]:
    with open(ML_DIR / "foods.csv", encoding="utf-8", newline="") as f:
        return frozenset(int(row["food_id"]) for row in csv.DictReader(f) if row["popular"] == "1")


class MLService:
    def __init__(self):
        self.foods = _load_foods()
        self._popular = _load_popular()
        self._row_by_id = {food.food_id: i for i, food in enumerate(self.foods)}
        self._tokens = [tokenize(food.food_name) for food in self.foods]
        self._classifier = joblib.load(ML_DIR / "food_group_classifier.joblib")
        self._index = joblib.load(ML_DIR / "food_index.joblib")
        if self._index["word_matrix"].shape[0] != len(self.foods):
            raise RuntimeError("food_index.joblib does not match foods.csv - re-run ml_pipeline")
        logger.info("Loaded %d foods and ML models", len(self.foods))

    # ── Search ───────────────────────────────────────────────────────

    def search_foods(self, query: str, limit: int = 10) -> list[dict]:
        """Rank foods whose name contains every word typed so far.

        The last words may be incomplete. If nothing matches, fall back to
        character similarity so typos ("chiken brest") still find something.
        """
        wanted = tokenize(_EVERYDAY_NAMES.get(query.strip().lower(), query))
        if not wanted:
            return []

        ranked = []
        for i, tokens in enumerate(self._tokens):
            score = self._match_score(wanted, tokens)
            if score is None:
                continue
            group = self.foods[i].category
            score -= _NICHE_GROUPS.get(group, 0.0)
            if group in _EATEN_COOKED and "raw" in tokens and "raw" not in wanted:
                score -= _RAW_PENALTY
            if self.foods[i].food_id in self._popular:
                score += _POPULAR_BONUS
            ranked.append((score, -i))
        ranked.sort(reverse=True)
        rows = [-neg for _, neg in ranked[:limit]]

        if not rows:
            similarity = self._cosine("char", " ".join(wanted))
            rows = [i for i in np.argsort(-similarity)[:limit] if similarity[i] > 0.25]
        return [asdict(self.foods[i]) for i in rows]

    @staticmethod
    def _match_score(wanted: list[str], tokens: list[str]) -> float | None:
        score = 0.0
        for word in wanted:
            best = 0.0
            for position, token in enumerate(tokens):
                if token == word:
                    value = 3.0
                elif token.startswith(word):
                    value = 1.5
                else:
                    continue
                best = max(best, value + 2.0 / (1 + position))
            if not best:
                return None
            score += best
        # Short names are the plain version of a food; long ones are variants.
        score -= 0.12 * len(tokens)
        plainness = sum(_PLAIN_WORDS.get(t, 0.0) for t in set(tokens) if t not in wanted)
        return score + max(-2.5, min(1.0, plainness))

    # ── Classification ───────────────────────────────────────────────

    def predict_group(
        self, food_name: str, protein_g: float, carbs_g: float, fat_g: float
    ) -> tuple[str | None, float]:
        """Predict the food group and its probability; None when unsure."""
        text = [model_text(food_name)]
        features = sp.hstack(
            [
                self._classifier["word"].transform(text),
                self._classifier["char"].transform(text),
                sp.csr_matrix(energy_shares(protein_g, carbs_g, fat_g)[None, :] * SHARES_WEIGHT),
            ],
            format="csr",
        )
        probabilities = self._classifier["model"].predict_proba(features)[0]
        best = int(np.argmax(probabilities))
        confidence = float(probabilities[best])
        if confidence < MIN_CONFIDENCE:
            return None, confidence
        return str(self._classifier["model"].classes_[best]), confidence

    # ── Recommendations ──────────────────────────────────────────────

    def _cosine(self, kind: str, text: str) -> np.ndarray:
        query = self._index[kind].transform([text])
        return np.asarray((self._index[f"{kind}_matrix"] @ query.T).todense()).ravel()

    def similar_foods(
        self,
        food_name: str,
        calories: float,
        protein_g: float,
        carbs_g: float,
        fat_g: float,
        weight_g: float | None = None,
        food_id: int | None = None,
        top_k: int = 5,
    ) -> list[dict]:
        """Foods with a similar name and nutrition profile, best first."""
        nutrition = self._index["nutrition"]
        row = self._row_by_id.get(food_id) if food_id is not None else None
        if row is not None:
            target = nutrition[row]
            food_name = self.foods[row].food_name
            columns = slice(None)
        elif weight_g:
            factor = 100.0 / weight_g
            target = nutrition_vector(
                calories * factor, protein_g * factor, carbs_g * factor, fat_g * factor
            )
            columns = slice(None)
        else:
            # Portion unknown: only the energy split is comparable.
            target = energy_shares(protein_g, carbs_g, fat_g)
            columns = slice(0, 3)

        text = " ".join(tokenize(food_name))
        name_score = 0.6 * self._cosine("word", text) + 0.4 * self._cosine("char", text)
        distance = np.linalg.norm(nutrition[:, columns] - target, axis=1)
        nutrition_score = np.exp(-distance / NUTRITION_SCALE)
        score = TEXT_WEIGHT * name_score + NUTRITION_WEIGHT * nutrition_score

        own_name = text
        results: list[dict] = []
        seen: dict[str, int] = {}
        for i in np.argsort(-score):
            food = self.foods[i]
            if i == row or " ".join(self._tokens[i]) == own_name:
                continue
            # USDA lists dozens of near-identical variants; keep the list useful.
            family = " ".join(self._tokens[i][:3])
            if seen.get(family, 0) >= 1:
                continue
            seen[family] = seen.get(family, 0) + 1
            results.append({**asdict(food), "similarity": round(float(score[i]), 4)})
            if len(results) == top_k:
                break
        return results


@lru_cache(maxsize=1)
def get_ml_service() -> MLService:
    """Load once, on first use (the app warms this up at startup)."""
    return MLService()
