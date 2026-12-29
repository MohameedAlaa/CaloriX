from datetime import UTC, datetime, timedelta

import pytest

from tests.conftest import PROFILE

TODAY = datetime.now(UTC).date()


def test_profile_targets(profile):
    # Mifflin-St Jeor: 10*80 + 6.25*180 - 5*30 + 5 = 1780; * 1.55 = 2759
    assert profile["bmr"] == 1780
    assert profile["daily_calorie_target"] == 2759
    energy = (
        profile["protein_target_g"] * 4 + profile["carb_target_g"] * 4 + profile["fat_target_g"] * 9
    )
    assert energy == pytest.approx(2759, abs=2)


def test_profile_update_and_validation(client, user, profile):
    changed = client.post("/api/v1/profile", json={**PROFILE, "goal": "Weight Loss"}, headers=user)
    assert changed.json()["daily_calorie_target"] == 2259
    assert changed.json()["id"] == profile["id"]
    bad = client.post("/api/v1/profile", json={**PROFILE, "weight_kg": 2}, headers=user)
    assert bad.status_code == 422


def test_profile_missing(client, user):
    assert client.get("/api/v1/profile", headers=user).status_code == 404


def test_meal_lifecycle(client, user, profile, add_meal):
    meal = add_meal(food_name="  Rice  ", food_category="Grains & Pasta")
    assert meal["food_name"] == "Rice"
    url = f"/api/v1/meals/{meal['id']}"

    changes = {"calories": 300, "portion_g": 230.5}
    updated = client.put(url, json=changes, headers=user).json()
    assert (updated["calories"], updated["protein"], updated["portion_g"]) == (300, 4, 230.5)
    cleared = client.put(url, json={"portion_g": None}, headers=user).json()
    assert cleared["portion_g"] is None

    day = client.get("/api/v1/meals?target_date=2026-01-15", headers=user).json()
    assert day["summary"]["total_calories"] == 300
    assert day["summary"]["remaining_calories"] == 2459
    assert [m["id"] for m in day["meals"]] == [meal["id"]]

    assert client.delete(url, headers=user).status_code == 204
    assert client.delete(url, headers=user).status_code == 404


@pytest.mark.parametrize(
    "change",
    [
        {"calories": None},
        {"calories": -1},
        {"food_name": " "},
        {"meal_type": "Brunch"},
        {"fat": 1e9},
        {"portion_g": 0},
    ],
)
def test_invalid_meal_update(client, user, add_meal, change):
    meal = add_meal()
    response = client.put(f"/api/v1/meals/{meal['id']}", json=change, headers=user)
    assert response.status_code == 422


def test_users_cannot_touch_each_others_data(client, sign_up, add_meal):
    meal = add_meal()
    stranger = sign_up("stranger")
    url = f"/api/v1/meals/{meal['id']}"
    assert client.put(url, json={"calories": 1}, headers=stranger).status_code == 404
    assert client.delete(url, headers=stranger).status_code == 404
    day = client.get("/api/v1/meals?target_date=2026-01-15", headers=stranger).json()
    assert day["meals"] == []


def test_today_follows_the_users_calendar(client, user, add_meal):
    tomorrow = TODAY + timedelta(days=1)  # e.g. already past midnight in Cairo
    add_meal(meal_date=str(tomorrow))

    def meals_today(client_date):
        headers = {**user, "X-Client-Date": str(client_date)}
        return len(client.get("/api/v1/meals", headers=headers).json()["meals"])

    assert meals_today(tomorrow) == 1
    assert meals_today(TODAY) == 0
    assert meals_today(TODAY + timedelta(days=40)) == 0  # nonsense is ignored


def test_metrics_empty(client, user):
    data = client.get("/api/v1/metrics", headers=user).json()
    assert data["days_logged"] == data["streak"] == data["average_calories"] == 0
    assert data["insights"] == []
    assert len(data["daily"]) == 7


def test_metrics(client, user, profile, add_meal):
    def log(days_ago, calories, **fields):
        add_meal(calories=calories, meal_date=str(TODAY - timedelta(days=days_ago)), **fields)

    # Nothing logged today yet: the streak must survive.
    log(1, 2700, protein=100, carbs=100, fat=100)
    log(2, 1300, protein=100, carbs=100, fat=100)
    log(2, 1500, protein=0, carbs=0, fat=0)
    log(3, 500, protein=100, carbs=100, fat=100)
    log(20, 9000)

    week = client.get("/api/v1/metrics?range=7D", headers=user).json()
    assert week["streak"] == 3
    assert week["days_logged"] == 3
    assert week["meals_logged"] == 4
    assert week["average_calories"] == 2000
    assert week["days_on_target"] == 2  # the 500 kcal day is not a success
    assert week["daily"][-1] == {"date": str(TODAY), "calories": 0, "logged": False}
    # By energy: 400 + 400 + 900 kcal
    assert [m["percent"] for m in week["macros"]] == [24, 24, 53]
    assert [i["type"] for i in week["insights"]][0] == "warning"

    month = client.get("/api/v1/metrics?range=30D", headers=user).json()
    assert month["days_logged"] == 4
    assert client.get("/api/v1/metrics?range=1Y", headers=user).status_code == 422
