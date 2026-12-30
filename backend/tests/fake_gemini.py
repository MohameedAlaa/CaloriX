"""A stand-in for the Gemini HTTP API.

The real google-genai SDK talks to it over HTTP, so tests cover how requests
are built and responses parsed, without a key or network access.

    python -m tests.fake_gemini 9099   # also handy for running the app offline
"""

import json
import re
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

SUGGESTION = {
    "name": "Chicken rice bowl",
    "description": "Pan-seared chicken over rice.",
    "ingredients_used": ["chicken", "rice"],
    "additional_ingredients": ["olive oil"],
    "estimated_calories": 520,
    "estimated_protein_g": 42.0,
    "estimated_carbs_g": 55.0,
    "estimated_fat_g": 14.0,
    "meal_type": "Lunch",
    "prep_time_minutes": 10,
    "cook_time_minutes": 20,
    "instructions": ["Cook the rice.", "Sear the chicken.", "Serve together."],
    "macro_fit_score": 88,
}
IMAGE = {
    "is_food": True,
    "dish_name": "Grilled chicken with rice",
    "detected_food_items": ["grilled chicken", "white rice"],
    "detected_ingredients": ["chicken", "rice", "parsley"],
    "estimated_calories": 610,
    "estimated_protein_g": 45.0,
    "estimated_carbs_g": 62.0,
    "estimated_fat_g": 18.0,
    "predicted_meal_category": "Lunch",
    "confidence_score": 0.82,
    "serving_size_estimate": "1 plate, about 400 g",
    "notes": "Oil amount is not visible.",
}


class FakeGemini:
    def __init__(self, port: int = 0):
        self.requests: list[dict] = []
        self.models: list[str] = []
        self.failures: dict[str, int] = {}  # model -> HTTP status
        self.slow: dict[str, float] = {}  # model -> seconds before it answers
        self.replies: list[dict] = []  # queued candidate parts, used first
        self.key_refused = False
        fake = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                model = re.search(r"models/([^:]+):", self.path).group(1)
                fake.requests.append(body)
                fake.models.append(model)
                if delay := fake.slow.get(model):
                    time.sleep(delay)
                    return None
                if fake.key_refused:  # as Google words it, with a 400
                    details = [{"reason": "API_KEY_INVALID"}]
                    error = {"code": 400, "message": "fake", "details": details}
                    return self.send(400, {"error": error})
                if status := fake.failures.get(model):
                    return self.send(status, {"error": {"code": status, "message": "fake"}})
                parts = [fake.replies.pop(0)] if fake.replies else [fake.default_part(body)]
                self.send(200, {"candidates": [{"content": {"role": "model", "parts": parts}}]})

            def send(self, status, payload):
                data = json.dumps(payload).encode()
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def log_message(self, *_):
                pass

        self.server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
        self.url = f"http://127.0.0.1:{self.server.server_port}"

    def start(self):
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        return self

    def reset(self):
        self.requests.clear()
        self.models.clear()
        self.failures.clear()
        self.slow.clear()
        self.replies.clear()
        self.key_refused = False

    @staticmethod
    def default_part(body: dict) -> dict:
        if "responseSchema" in body.get("generationConfig", {}):
            has_image = any("inlineData" in p for c in body["contents"] for p in c["parts"])
            return {"text": json.dumps(IMAGE if has_image else {"suggestions": [SUGGESTION]})}

        last = body["contents"][-1]["parts"][-1]
        if "functionResponse" in last:
            return {"text": f"All set! {last['functionResponse']['response']['result']}"}
        if match := re.search(r"log (.+)", last.get("text", ""), re.I):
            args = {
                "food_name": match.group(1),
                "meal_type": "Breakfast",
                "calories": 143,
                "protein": 12.6,
                "carbs": 0.7,
                "fat": 9.5,
            }
            return {"functionCall": {"name": "add_meal", "args": args}, "thoughtSignature": "c2ln"}
        return {
            "text": "Here are **three ideas**:\n\n- Greek yogurt with berries\n- Lentil soup\n"
            "- Grilled fish with salad\n\n1. Start with protein.\n2. Add vegetables."
        }


if __name__ == "__main__":
    server = FakeGemini(int(sys.argv[1]) if len(sys.argv) > 1 else 9099)
    print(f"Fake Gemini on {server.url}")
    server.server.serve_forever()
