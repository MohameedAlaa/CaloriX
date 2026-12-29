import csv

import pytest

from app.services.ml_service import ML_DIR


@pytest.fixture(scope="module")
def foods():
    with open(ML_DIR / "foods.csv", encoding="utf-8", newline="") as f:
        return {row["food_name"]: row for row in csv.DictReader(f)}


@pytest.mark.parametrize(
    ("name", "kcal"),
    [
        # Published USDA values. The original file listed several of these in kJ.
        ("Egg, whole, raw, fresh", 143),
        ("Rice, white, long-grain, regular, cooked, enriched, with salt", 130),
        ("Chicken, broilers or fryers, breast, meat only, cooked, roasted", 165),
        ("Oil, olive, salad or cooking", 884),
        ("Butter, salted", 717),
        ("Bananas, raw", 89),
        ("APPLEBEE'S, 9 oz house sirloin steak", 189),
        ("Alcoholic beverage, distilled, vodka, 80 proof", 231),
    ],
)
def test_energy_is_in_kcal(foods, name, kcal):
    assert float(foods[name]["kcal_100g"]) == pytest.approx(kcal, abs=1)


def test_no_impossible_or_missing_energy(foods):
    for name, row in foods.items():
        kcal, protein, carbs, fat = (
            float(row[k]) for k in ("kcal_100g", "protein_100g", "carbs_100g", "fat_100g")
        )
        assert 0 <= kcal <= 905, name
        assert protein + carbs + fat <= 101, name
        if protein * 4 + fat * 9 > 20:
            assert kcal > 0, name


@pytest.mark.parametrize(
    ("query", "first"),
    [
        ("egg", "Egg, whole, raw, fresh"),
        ("EGGS", "Egg, whole, raw, fresh"),
        ("banana", "Bananas, raw"),
        ("apple", "Apples, raw, with skin"),
        ("rice", "Rice, white, medium-grain, enriched, cooked"),
        ("chicken breast", "Chicken, broilers or fryers, breast, meat only, cooked, roasted"),
        ("fries", "Fast foods, potato, french fried in vegetable oil"),
        ("koshari", "Koshari (كشري)"),
        # Arabic, with and without "ال", hamza and ة/ه
        ("كشرى", "Koshari (كشري)"),
        ("عيش", "Baladi bread, whole-wheat flatbread (عيش بلدي)"),
        ("الموز", "Bananas, raw"),
        ("ارز", "Rice, white, medium-grain, enriched, cooked"),
        ("أرز", "Rice, white, medium-grain, enriched, cooked"),
        ("بيضه مسلوقه", "Egg, whole, cooked, hard-boiled"),
        ("فول مدمس", "Foul medames, with oil and lemon (فول مدمس)"),
    ],
)
def test_search_ranks_the_plain_food_first(client, user, query, first):
    results = client.get("/api/v1/ml/foods", params={"q": query}, headers=user).json()["results"]
    assert results[0]["food_name"] == first


def test_search_edge_cases(client, user):
    def search(q, **params):
        response = client.get("/api/v1/ml/foods", params={"q": q, **params}, headers=user)
        return response.status_code, response.json().get("results")

    assert "Chicken" in search("chiken brest")[1][0]["food_name"]  # typo
    assert search("c++ (")[0] == 200  # was a regex error
    assert search("!!")[1] == []
    assert search("a")[0] == 422
    assert len(search("beef", limit=3)[1]) == 3


def test_predict(client, user):
    def predict(name, protein, carbs, fat):
        body = {"food_name": name, "protein_g": protein, "carbs_g": carbs, "fat_g": fat}
        return client.post("/api/v1/ml/predict", json=body, headers=user).json()

    assert predict("grilled chicken breast", 31, 0, 3.6)["predicted_category"] == "Poultry"
    # Works on any portion: only the energy split matters.
    assert predict("apple", 0.3, 14, 0.2) == predict("apple", 3, 140, 2)
    assert predict("شاورما", 20, 10, 12)["predicted_category"] is None  # unsure, not wrong


def test_similar_foods(client, user):
    def similar(**body):
        response = client.post("/api/v1/ml/similar-foods", json=body, headers=user)
        assert response.status_code == 200
        return response.json()["results"]

    egg = client.get("/api/v1/ml/foods?q=egg", headers=user).json()["results"][0]
    results = similar(food_id=egg["food_id"], top_k=5)
    assert len(results) == 5
    assert egg["food_id"] not in [r["food_id"] for r in results]
    scores = [r["similarity"] for r in results]
    assert scores == sorted(scores, reverse=True)

    typed = similar(food_name="greek yogurt", calories=150, protein_g=15, carbs_g=8, fat_g=4)
    assert "Yogurt" in typed[0]["food_name"]
    assert similar(food_id=-1, food_name="")  # unknown id falls back


def test_egyptian_dishes_are_plausible(foods):
    dishes = [row for row in foods.values() if row["food_group"] == "Egyptian Dishes"]
    assert len(dishes) >= 24
    for dish in dishes:
        kcal, protein, carbs, fat = (
            float(dish[k]) for k in ("kcal_100g", "protein_100g", "carbs_100g", "fat_100g")
        )
        assert 30 < kcal < 450, dish["food_name"]
        assert kcal == pytest.approx(protein * 4 + carbs * 4 + fat * 9, rel=0.15), dish["food_name"]
        assert 20 <= float(dish["serving_size_g"]) <= 400


def test_portions_are_single_servings(foods):
    assert all(1 <= float(row["serving_size_g"]) <= 400 for row in foods.values())


def test_unknown_arabic_word_finds_nothing(client, user):
    response = client.get("/api/v1/ml/foods", params={"q": "قطة"}, headers=user)
    assert response.json()["results"] == []
