"""Stand-ins for Google's signing keys, the Gmail script and Brevo, over HTTP.

python -m tests.fake_accounts 9098   # also handy for running the app offline
"""

import json
import re
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from jwt.algorithms import RSAAlgorithm

_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
_OTHER_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)


class FakeAccounts:
    CLIENT_ID = "calorix-test.apps.googleusercontent.com"

    def __init__(self, port: int = 0):
        self.emails: list[dict] = []
        self.api_keys: list[str | None] = []
        self.reset()
        fake = self

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                if self.path == "/certs":
                    jwk = RSAAlgorithm.to_jwk(_KEY.public_key(), as_dict=True)
                    self.send(200, {"keys": [{**jwk, "kid": "k1", "alg": "RS256", "use": "sig"}]})
                elif self.path == "/gmail-result":
                    self.send(200, {"ok": True})
                elif self.path == "/senders":
                    self.send(200, {"senders": fake.senders})
                elif self.path.startswith("/last-code?"):  # /last-code?mona@gmail.com
                    self.send(200, {"code": fake.code(self.path.split("?")[1])})
                elif self.path.startswith("/credential/"):
                    self.send(200, {"credential": fake.credential(self.path.split("/")[-1])})
                else:
                    self.send(404, {})

            def do_POST(self):
                body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                if self.path == "/gmail":  # Apps Script answers through a redirect
                    if fake.email_status != 201:
                        page = "<style>p{color:red}</style><p>Script function not found:\n doPost</p>"
                        self.send(200, page)
                        return
                    recipient = {"to": [{"email": body["to"]}], "textContent": body["text"]}
                    fake.emails.append({**body, **recipient})
                    self.send(302, {}, Location="/gmail-result")
                    return
                if fake.email_status == 201:
                    fake.emails.append(body)
                    fake.api_keys.append(self.headers["api-key"])
                self.send(fake.email_status, {"messageId": "<1@fake>"})

            def send(self, status, payload, **headers):
                data = (payload if isinstance(payload, str) else json.dumps(payload)).encode()
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.send_header("Content-Length", str(len(data)))
                for name, value in headers.items():
                    self.send_header(name, value)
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
        self.emails.clear()
        self.api_keys.clear()
        self.email_status = 201
        self.senders = [{"id": 1, "name": "Me", "email": "owner@example.com", "active": True}]

    def code(self, to: str | None = None) -> str:
        """The code in the last email, or in the last one to an address."""
        emails = [e for e in self.emails if to in (None, e["to"][0]["email"])]
        return re.search(r"\b\d{6}\b", emails[-1]["textContent"]).group()

    def credential(self, account: str = "mona", *, forged: bool = False, **claims) -> str:
        now = int(time.time())
        payload = {
            "iss": "https://accounts.google.com",
            "aud": self.CLIENT_ID,
            "sub": f"google-{account}",
            "email": f"{account}@gmail.com",
            "email_verified": True,
            "name": account.title(),
            "iat": now,
            "exp": now + 3600,
            **claims,
        }
        key = _OTHER_KEY if forged else _KEY
        return jwt.encode(payload, key, algorithm="RS256", headers={"kid": "k1"})


if __name__ == "__main__":
    server = FakeAccounts(int(sys.argv[1]) if len(sys.argv) > 1 else 9098)
    print(f"Fake Google keys and email on {server.url}")
    server.server.serve_forever()
