"""Text helpers shared by the training pipeline and the API.

Training and serving must normalise food names in exactly the same way, so
both sides import from here.
"""

import re

from app.ml.arabic import translate

# USDA names start with catalogue prefixes that give the category away
# ("Beverages, tea, ..."). Nobody types those, so they are removed before the
# classifier sees the name - otherwise the model would just learn the prefix.
_CATALOGUE_PREFIX = re.compile(
    r"^(?:alcoholic beverages?|beverages?|cereals(?: ready-to-eat)?|spices?|snacks?|"
    r"babyfood|infant formula|soup|sauce|gravy|candies|cookies|desserts|fast foods?|"
    r"restaurant(?:, [a-z ]+)?|school lunch|game meat|leavening agents|nuts|seeds|fish|"
    r"mollusks|crustaceans|salad dressing|sweeteners?|vegetables?|fruit)\s*,\s*",
)
_NON_WORD = re.compile(r"[^a-z0-9%]+")


def normalize_name(name: str | None) -> str:
    """Lower-case, English words only, punctuation collapsed to single spaces."""
    return _NON_WORD.sub(" ", translate((name or "").lower())).strip()


def strip_category_prefix(name: str | None) -> str:
    """Drop a leading USDA catalogue prefix, keeping the actual food."""
    lowered = (name or "").lower().strip()
    stripped = _CATALOGUE_PREFIX.sub("", lowered)
    return stripped or lowered


def singular(token: str) -> str:
    """Tiny plural folding: 'eggs' -> 'egg', 'berries' -> 'berry'."""
    if len(token) > 4 and token.endswith("ies"):
        return token[:-3] + "y"
    if len(token) > 4 and token.endswith(("oes", "shes", "ches", "sses", "xes")):
        return token[:-2]
    if len(token) > 3 and token.endswith("s") and not token.endswith(("ss", "us", "is")):
        return token[:-1]
    return token


def tokenize(name: str | None) -> list[str]:
    """Normalised, singularised word tokens."""
    return [singular(t) for t in normalize_name(name).split()]


def model_text(name: str | None) -> str:
    """Text the classifier and recommender are fitted on."""
    return " ".join(tokenize(strip_category_prefix(name)))
