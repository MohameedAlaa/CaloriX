"""Numeric features shared by training and serving."""

import numpy as np

# Everyday foods top out around 900 kcal/100 g; scaling by these keeps every
# numeric feature in roughly the 0-1 range.
KCAL_SCALE = 900.0
GRAM_SCALE = 100.0


def energy_shares(protein: float, carbs: float, fat: float) -> np.ndarray:
    """Share of energy from protein, carbs and fat.

    Independent of portion size, so it works for "one plate" exactly as well
    as for "per 100 g" - users rarely know the weight of what they log.
    """
    energy = np.array([4.0 * protein, 4.0 * carbs, 9.0 * fat], dtype=np.float32)
    total = float(energy.sum())
    return energy / total if total > 0 else np.zeros(3, dtype=np.float32)


def nutrition_vector(kcal: float, protein: float, carbs: float, fat: float) -> np.ndarray:
    """Per-100 g nutrition profile used to compare foods."""
    return np.concatenate(
        [
            energy_shares(protein, carbs, fat),
            np.array(
                [
                    kcal / KCAL_SCALE * 2.0,
                    protein / GRAM_SCALE * 2.0,
                    carbs / GRAM_SCALE,
                    fat / GRAM_SCALE,
                ],
                dtype=np.float32,
            ),
        ]
    ).astype(np.float32)
