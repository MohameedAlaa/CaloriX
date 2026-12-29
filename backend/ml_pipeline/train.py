"""Train and evaluate the food-group classifier and the similarity index.

    python -m ml_pipeline.clean_data && python -m ml_pipeline.train

Every number written to metadata.json is measured on data the evaluated model
did not see:

* grouped CV  - all variants of a food ("Beef, chuck, ...") stay in one fold,
  so the score is not inflated by near-duplicates.
* everyday    - a small hand-written list phrased the way people type
  ("grilled chicken breast"), never used for training.
"""

import json
from datetime import date
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import scipy.sparse as sp
import sklearn
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import StratifiedGroupKFold

from app.ml.features import energy_shares, nutrition_vector
from app.ml.text import model_text, strip_category_prefix, tokenize
from ml_pipeline.clean_data import EGYPTIAN
from ml_pipeline.clean_data import OUT as FOODS_CSV

ML_DIR = FOODS_CSV.parent
EVERYDAY_CSV = Path(__file__).parent / "data" / "everyday_foods.csv"

# These describe who eats a food, not what it is, so they are not targets.
NOT_A_FOOD_TYPE = {"Baby Food", "Traditional Foods", EGYPTIAN}
SHARES_WEIGHT = 1.5
SEED = 42


def make_vectorizers() -> dict:
    return {
        "word": TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True, dtype=np.float32),
        "char": TfidfVectorizer(
            analyzer="char_wb",
            ngram_range=(3, 5),
            min_df=5,
            max_features=20000,
            sublinear_tf=True,
            dtype=np.float32,
        ),
    }


def shares_matrix(df, p="protein_100g", c="carbs_100g", f="fat_100g") -> np.ndarray:
    return np.vstack([energy_shares(*row) for row in df[[p, c, f]].to_numpy()])


def assemble(vectorizers, texts, shares) -> sp.csr_matrix:
    return sp.hstack(
        [
            vectorizers["word"].transform(texts),
            vectorizers["char"].transform(texts),
            sp.csr_matrix(shares * SHARES_WEIGHT),
        ],
        format="csr",
        dtype=np.float32,
    )


def training_rows(df):
    """Each food twice: full USDA name, and just its leading words.

    People type "chicken breast", not "Chicken, broilers or fryers, breast,
    meat only, cooked, roasted", so the model has to handle both.
    """
    full = df["food_name"].map(model_text)
    short = df["food_name"].map(lambda n: " ".join(model_text(n).split()[:2]))
    return pd.concat([full, short]).tolist()


def fit_classifier(df):
    texts = training_rows(df)
    shares = shares_matrix(df)
    vectorizers = make_vectorizers()
    for vectorizer in vectorizers.values():
        vectorizer.fit(texts)
    features = assemble(vectorizers, texts, np.vstack([shares, shares]))
    labels = np.concatenate([df["food_group"], df["food_group"]])
    model = LogisticRegression(C=20.0, max_iter=2000, class_weight="balanced")
    model.fit(features, labels)
    return vectorizers, model


def predict(vectorizers, model, names, shares):
    return model.predict(assemble(vectorizers, [model_text(n) for n in names], shares))


def evaluate_classifier(df, everyday) -> dict:
    # Group by the food itself ("tea", "beef"), after the catalogue prefix.
    groups = df["food_name"].map(lambda n: model_text(strip_category_prefix(n).split(",")[0]) or n)
    folds = StratifiedGroupKFold(5, shuffle=True, random_state=SEED)

    def run_fold(train_idx, test_idx):
        vectorizers, model = fit_classifier(df.iloc[train_idx])
        test = df.iloc[test_idx]
        return test_idx, predict(vectorizers, model, test["food_name"], shares_matrix(test))

    predicted = pd.Series(index=df.index, dtype=object)
    results = joblib.Parallel(n_jobs=-1)(
        joblib.delayed(run_fold)(*split) for split in folds.split(df, df["food_group"], groups)
    )
    for test_idx, fold_pred in results:
        predicted.iloc[test_idx] = fold_pred

    vectorizers, model = fit_classifier(df)
    everyday_pred = predict(
        vectorizers,
        model,
        everyday["food_name"],
        shares_matrix(everyday, "protein_g", "carbs_g", "fat_g"),
    )
    truth = df["food_group"]
    misses = everyday[everyday_pred != everyday["food_group"]].assign(
        predicted=everyday_pred[everyday_pred != everyday["food_group"]]
    )
    print(misses[["food_name", "food_group", "predicted"]].to_string(index=False))
    per_class = f1_score(truth, predicted, average=None, labels=sorted(truth.unique()))
    print(dict(zip(sorted(truth.unique()), per_class.round(2), strict=True)))
    return {
        "majority_baseline_accuracy": round(float(truth.value_counts(normalize=True).iloc[0]), 4),
        "grouped_cv_accuracy": round(accuracy_score(truth, predicted), 4),
        "grouped_cv_macro_f1": round(f1_score(truth, predicted, average="macro"), 4),
        "everyday_foods_accuracy": round(accuracy_score(everyday["food_group"], everyday_pred), 4),
        "everyday_foods_count": int(len(everyday)),
    }


# ── Similarity index ─────────────────────────────────────────────────


def build_index(foods) -> dict:
    texts = foods["food_name"].map(lambda n: " ".join(tokenize(n)))
    vectorizers = make_vectorizers()
    word = vectorizers["word"].fit_transform(texts)
    char = vectorizers["char"].fit_transform(texts)
    nutrition = np.vstack(
        [
            nutrition_vector(*row)
            for row in foods[["kcal_100g", "protein_100g", "carbs_100g", "fat_100g"]].to_numpy()
        ]
    )
    return {**vectorizers, "word_matrix": word, "char_matrix": char, "nutrition": nutrition}


def main() -> None:
    foods = pd.read_csv(FOODS_CSV)
    labelled = foods[~foods["food_group"].isin(NOT_A_FOOD_TYPE)].reset_index(drop=True)
    everyday = pd.read_csv(EVERYDAY_CSV)

    metrics = evaluate_classifier(labelled, everyday)
    print(json.dumps(metrics, indent=2))

    vectorizers, model = fit_classifier(labelled)
    model.coef_ = model.coef_.astype(np.float32)
    model.intercept_ = model.intercept_.astype(np.float32)
    joblib.dump(
        {**vectorizers, "model": model}, ML_DIR / "food_group_classifier.joblib", compress=3
    )
    joblib.dump(build_index(foods), ML_DIR / "food_index.joblib", compress=3)

    metadata = {
        "version": "3.0",
        "trained_on": date.today().isoformat(),
        "scikit_learn": sklearn.__version__,
        "dataset": "USDA FoodData Central (Foundation + SR Legacy)",
        "added": "Egyptian dishes estimated from USDA ingredients",
        "foods": int(len(foods)),
        "nutrient_basis": "per 100 g, energy in kcal",
        "classifier": {
            "task": "food group from name + macro energy shares",
            "algorithm": "TF-IDF (word + char n-grams) + multinomial logistic regression",
            "classes": sorted(labelled["food_group"].unique()),
            "training_foods": int(len(labelled)),
            "metrics": metrics,
        },
        "recommender": {
            "algorithm": "cosine TF-IDF name similarity blended with per-100 g nutrition distance",
        },
    }
    (ML_DIR / "metadata.json").write_text(json.dumps(metadata, indent=2) + "\n")
    for path in sorted(ML_DIR.glob("*.joblib")):
        print(f"{path.name:32} {path.stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
