from datetime import UTC, datetime

import pytest
from google import genai
from google.genai import types

from app.services import ai_client

TODAY = datetime.now(UTC).date()
PNG = ("meal.png", b"\x89PNG fake", "image/png")


def analyze(client, user, file=PNG, **data):
    return client.post("/api/v1/ai/analyze-image", files={"file": file}, data=data, headers=user)


def suggest(client, user, **body):
    body = {"ingredients": ["chicken", "rice"], **body}
    return client.post("/api/v1/ai/suggest-meals", json=body, headers=user)


@pytest.fixture
def chat(client, user):
    created = client.post("/api/v1/ai-chat/sessions", json={}, headers=user).json()
    url = f"/api/v1/ai-chat/sessions/{created['id']}"

    def send(message):
        return client.post(f"{url}/message", json={"message": message}, headers=user)

    send.url = url
    return send


def test_suggest_meals(client, user, profile, add_meal, gemini):
    add_meal(calories=759, meal_date=str(TODAY))
    response = suggest(client, user, max_calories=600, dietary_preferences=["Halal"])
    data = response.json()
    assert response.status_code == 200, data
    assert data["remaining_calories"] == 2000
    assert data["suggestions"][0]["name"] == "Chicken rice bowl"
    prompt = gemini.requests[0]["contents"][0]["parts"][0]["text"]
    assert "chicken, rice" in prompt and "Halal" in prompt and "600" in prompt


def test_suggest_without_profile_does_not_invent_targets(client, user):
    assert suggest(client, user).json()["remaining_calories"] is None


def test_analyze_image(client, user, gemini):
    data = analyze(client, user, meal_type="Dinner").json()
    assert data["dish_name"] == "Grilled chicken with rice"
    parts = gemini.requests[0]["contents"][0]["parts"]
    assert parts[0]["inlineData"]["mime_type"] == "image/png"


def test_analyze_image_rejects_bad_files(client, user, gemini):
    assert analyze(client, user, ("a.pdf", b"x", "application/pdf")).status_code == 415
    assert analyze(client, user, ("a.png", b"", "image/png")).status_code == 400
    big = ("a.png", b"0" * (10 * 1024 * 1024 + 1), "image/png")
    assert analyze(client, user, big).status_code == 413
    assert gemini.requests == []


@pytest.mark.parametrize("status", [404, 503, 504])
def test_falls_back_to_the_next_model(client, user, gemini, status):
    gemini.failures["model-a"] = status
    assert suggest(client, user).status_code == 200
    assert gemini.models == ["model-a", "model-b"]


@pytest.mark.parametrize(("status", "expected"), [(429, 503), (403, 503), (400, 502)])
def test_provider_errors_are_clean(client, user, gemini, status, expected):
    gemini.failures.update({"model-a": status, "model-b": status})
    response = suggest(client, user)
    assert response.status_code == expected
    assert "fake" not in response.json()["detail"]


def test_a_busy_model_is_named_even_if_the_last_one_is_gone(client, user, gemini):
    gemini.failures.update({"model-a": 503, "model-b": 404})
    response = suggest(client, user)
    assert response.status_code == 503
    assert "busy" in response.json()["detail"]


def test_a_model_that_never_answers_is_skipped(client, user, gemini, monkeypatch):
    impatient = genai.Client(
        api_key="k", http_options=types.HttpOptions(base_url=gemini.url, timeout=500)
    )
    monkeypatch.setattr(ai_client, "_client", lambda: impatient)
    gemini.slow["model-a"] = 1.5
    assert suggest(client, user).status_code == 200
    assert gemini.models == ["model-a", "model-b"]


def test_a_wrong_key_is_named(client, user, gemini):
    gemini.key_refused = True
    response = suggest(client, user)
    assert response.status_code == 503
    assert "API key" in response.json()["detail"]


def test_unreachable_provider_is_clean(client, user, monkeypatch):
    unreachable = genai.Client(
        api_key="k", http_options=types.HttpOptions(base_url="http://127.0.0.1:9", timeout=2000)
    )
    monkeypatch.setattr(ai_client, "_client", lambda: unreachable)
    response = suggest(client, user)
    assert response.status_code == 502
    assert "did not respond" in response.json()["detail"]


def test_malformed_answer(client, user, gemini):
    gemini.replies.append({"text": "Sorry, here is prose instead of JSON"})
    assert suggest(client, user).status_code == 502


def test_ai_rate_limit(client, user, monkeypatch):
    from app.auth.dependencies import ai_limiter

    monkeypatch.setattr(ai_limiter, "limit", 2)
    codes = [suggest(client, user).status_code for _ in range(3)]
    assert codes == [200, 200, 429]


def test_chat_keeps_the_whole_history(client, user, chat, gemini):
    for i in range(20):
        assert chat(f"question {i}").status_code == 200
    session = client.get(chat.url, headers=user).json()
    assert session["title"] == "question 0"
    assert [m["role"] for m in session["messages"]] == ["user", "model"] * 20
    assert session["messages"][0]["content"] == "question 0"  # used to be deleted
    assert gemini.requests[-1]["contents"][-1]["parts"][0]["text"] == "question 19"
    assert gemini.requests[-1]["contents"][0]["role"] == "user"


def test_chat_logs_a_meal(client, user, chat, gemini):
    reply = chat("log two boiled eggs").json()
    assert reply["data_changed"] is True
    assert "two boiled eggs" in reply["message"]["content"]
    meals = client.get("/api/v1/meals", headers=user).json()["meals"]
    assert [(m["food_name"], m["calories"]) for m in meals] == [("two boiled eggs", 143)]
    # Gemini requires its thought signature back when a tool result is sent.
    assert gemini.requests[1]["contents"][-2]["parts"][0]["thoughtSignature"] == "c2ln"


def test_chat_updates_weight(client, user, chat, profile, gemini):
    gemini.replies.append({"functionCall": {"name": "update_weight", "args": {"weight_kg": 75}}})
    assert chat("I weigh 75 now").json()["data_changed"] is True
    updated = client.get("/api/v1/profile", headers=user).json()
    assert updated["weight_kg"] == 75
    assert updated["daily_calorie_target"] < profile["daily_calorie_target"]


def test_chat_rejects_bad_tool_calls(client, user, sign_up, chat, add_meal, profile, gemini):
    stranger = sign_up("stranger")
    meal = {
        "food_name": "Private", "calories": 1, "meal_type": "Snack", "meal_date": str(TODAY),
    }  # fmt: skip
    other = client.post("/api/v1/meals", json=meal, headers=stranger).json()
    for call in (
        {"name": "delete_meal", "args": {"meal_id": other["id"]}},
        {"name": "update_weight", "args": {"weight_kg": 9000}},
        {"name": "add_meal", "args": {"food_name": "x"}},
        {"name": "drop_tables", "args": {}},
    ):
        gemini.replies.append({"functionCall": call})
        assert chat("do it").json()["data_changed"] is False
    assert len(client.get("/api/v1/meals", headers=stranger).json()["meals"]) == 1
    assert client.get("/api/v1/profile", headers=user).json()["weight_kg"] == 80


def test_failed_message_is_not_stored(client, user, chat, gemini):
    gemini.failures.update({"model-a": 500, "model-b": 500})
    assert chat("hello").status_code == 502
    assert client.get(chat.url, headers=user).json()["messages"] == []


def test_chats_are_private_and_deletable(client, user, sign_up, chat):
    chat("hello")
    stranger = sign_up("stranger")
    assert client.get(chat.url, headers=stranger).status_code == 404
    assert client.delete(chat.url, headers=stranger).status_code == 404
    renamed = client.put(f"{chat.url}/title", json={"title": "Plan"}, headers=user)
    assert renamed.json()["title"] == "Plan"
    assert client.delete(chat.url, headers=user).status_code == 204
    assert client.get("/api/v1/ai-chat/sessions", headers=user).json() == []
