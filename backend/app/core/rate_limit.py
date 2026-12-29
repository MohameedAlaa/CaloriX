"""Small in-memory sliding-window rate limiter.

Enough for a single-process deployment. With several instances the counters
would have to live in shared storage such as Redis.
"""

import math
import threading
import time
from collections import defaultdict, deque

from fastapi import HTTPException, status


class RateLimiter:
    def __init__(self, limit: int, window_seconds: int, message: str):
        self.limit = limit
        self.window = window_seconds
        self.message = message
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def _prune(self, key: str, now: float) -> deque[float]:
        hits = self._hits[key]
        while hits and hits[0] <= now - self.window:
            hits.popleft()
        return hits

    def check(self, key: str) -> None:
        """Raise 429 if the key is over its limit, without recording a hit."""
        with self._lock:
            now = time.monotonic()
            hits = self._prune(key, now)
            if len(hits) >= self.limit:
                retry_after = math.ceil(hits[0] + self.window - now)
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=self.message,
                    headers={"Retry-After": str(max(1, retry_after))},
                )
            if not hits:
                del self._hits[key]

    def record(self, key: str) -> None:
        with self._lock:
            now = time.monotonic()
            self._prune(key, now).append(now)
            if len(self._hits) > 10_000:  # forget idle keys
                for stale in [k for k in self._hits if not self._prune(k, now)]:
                    del self._hits[stale]

    def hit(self, key: str) -> None:
        """Check and record in one step."""
        self.check(key)
        self.record(key)

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()
