"""A tiny in-memory "N times per window" limiter (resets when the server restarts; fine for one small server)."""
import time

from fastapi import Request

from app.core.config import settings


class RateLimiter:
    def __init__(self, max_hits: int, window_seconds: int):
        self.max_hits, self.window = max_hits, window_seconds
        self._hits: dict[str, list[float]] = {}

    def _recent(self, key: str) -> list[float]:
        now = time.time()
        self._hits[key] = [t for t in self._hits.get(key, []) if now - t < self.window]
        return self._hits[key]

    def blocked(self, key: str) -> bool:
        return len(self._recent(key)) >= self.max_hits

    def hit(self, key: str) -> None:
        self._recent(key).append(time.time())

    def clear(self) -> None:
        self._hits.clear()


def client_ip(request: Request) -> str:
    """The visitor's address. Behind our own Nginx (TRUST_PROXY_HEADERS=true) it is the first X-Forwarded-For value,
    which Nginx sets itself (see README "Deploying"). Otherwise it is the direct connection."""
    if settings.TRUST_PROXY_HEADERS:
        forwarded = request.headers.get("x-forwarded-for", "")
        first = forwarded.split(",")[0].strip()
        if first:
            return first
    return request.client.host if request.client else "unknown"
