"""Distributed Redis Lua rate limiter and trusted proxy IP resolution."""

import hashlib
import ipaddress
import logging
import time
from dataclasses import dataclass

from django.conf import settings
from redis.exceptions import RedisError
from rest_framework.exceptions import APIException

from apps.common.middleware import HTTP_429_TOTAL
from apps.common.redis_clients import get_security_redis

logger = logging.getLogger(__name__)

SLIDING_WINDOW_LUA = """
local key = KEYS[1]
local seq_key = KEYS[2]
local now = tonumber(ARGV[1])
local window_ms = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local window_sec = tonumber(ARGV[4])
local cutoff = now - window_ms

redis.call('ZREMRANGEBYSCORE', key, '-inf', cutoff)
local current = redis.call('ZCARD', key)
if current >= limit then
    local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
    local reset_ms = now + window_ms
    if oldest and #oldest >= 2 then
        reset_ms = tonumber(oldest[2]) + window_ms
    end
    local retry_after = math.max(1, math.ceil((reset_ms - now) / 1000))
    return {0, current, 0, math.floor(reset_ms / 1000), retry_after}
end

local seq = redis.call('INCR', seq_key)
redis.call('EXPIRE', seq_key, window_sec + 5)
redis.call('ZADD', key, now, tostring(now) .. ':' .. tostring(seq))
redis.call('EXPIRE', key, window_sec + 5)
local remaining = limit - (current + 1)
local reset_sec = math.floor((now + window_ms) / 1000)
return {1, current + 1, remaining, reset_sec, 0}
"""


@dataclass(frozen=True)
class RateLimitResult:
    allowed: bool
    limit: int
    remaining: int
    reset_at: int
    retry_after: int


class RateLimitExceeded(APIException):
    status_code = 429
    default_code = "RATE_LIMIT_EXCEEDED"
    default_detail = "Too many requests. Please try again later."

    def __init__(self, result: RateLimitResult, scope: str):
        self.result = result
        self.scope = scope
        super().__init__(detail=self.default_detail, code=self.default_code)


class SecurityBackendUnavailable(APIException):
    status_code = 503
    default_code = "SECURITY_BACKEND_UNAVAILABLE"
    default_detail = "Security service temporarily unavailable. Please try again shortly."


def _is_trusted_proxy(ip_str: str) -> bool:
    try:
        addr = ipaddress.ip_address(ip_str)
    except ValueError:
        return False
    for net in getattr(settings, "TRUSTED_PROXY_IPS", []):
        try:
            if "/" in net:
                if addr in ipaddress.ip_network(net, strict=False):
                    return True
            elif addr == ipaddress.ip_address(net):
                return True
        except ValueError:
            continue
    return False


def get_client_ip(request) -> str:
    """Resolve client IP without trusting spoofed X-Forwarded-For from untrusted origins."""
    remote_addr = (request.META.get("REMOTE_ADDR") or "127.0.0.1").strip()
    if not _is_trusted_proxy(remote_addr):
        return remote_addr

    x_forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR", "")
    if not x_forwarded_for:
        return remote_addr

    parts = [p.strip() for p in x_forwarded_for.split(",") if p.strip()]
    for candidate in reversed(parts):
        if not _is_trusted_proxy(candidate):
            try:
                ipaddress.ip_address(candidate)
                return candidate
            except ValueError:
                return remote_addr
    return parts[0] if parts else remote_addr


def hash_identifier(identifier: str) -> str:
    return hashlib.sha256(identifier.strip().lower().encode("utf-8")).hexdigest()[:32]


def check_rate_limit(
    scope: str,
    identifier: str,
    limit: int | None = None,
    window_seconds: int | None = None,
    fail_closed: bool = True,
) -> RateLimitResult:
    """Enforce atomic distributed sliding-window rate limit using Redis Lua."""
    if not getattr(settings, "RATE_LIMIT_ENABLED", True):
        now = int(time.time())
        return RateLimitResult(
            allowed=True, limit=9999, remaining=9999, reset_at=now + 60, retry_after=0
        )

    configured = getattr(settings, "RATE_LIMITS", {}).get(scope)
    if limit is None or window_seconds is None:
        if configured:
            limit, window_seconds = configured
        else:
            limit, window_seconds = (60, 60)

    id_hash = hash_identifier(identifier)
    zset_key = f"alpha:v1:ratelimit:{scope}:{id_hash}"
    seq_key = f"alpha:v1:ratelimit:seq:{scope}:{id_hash}"
    now_ms = int(time.time() * 1000)
    window_ms = window_seconds * 1000

    try:
        client = get_security_redis()
        res = client.eval(
            SLIDING_WINDOW_LUA,
            2,
            zset_key,
            seq_key,
            now_ms,
            window_ms,
            limit,
            window_seconds,
        )
        allowed = bool(int(res[0]))
        remaining = max(0, int(res[2]))
        reset_at = int(res[3])
        retry_after = int(res[4])
        result = RateLimitResult(
            allowed=allowed,
            limit=limit,
            remaining=remaining,
            reset_at=reset_at,
            retry_after=retry_after,
        )
        if not allowed:
            HTTP_429_TOTAL.labels(scope=scope).inc()
        return result
    except RedisError as exc:
        logger.error("Security Redis unavailable during rate limit check (%s): %s", scope, exc)
        if fail_closed and not getattr(settings, "RATE_LIMIT_FAIL_OPEN_ON_CACHE", False):
            raise SecurityBackendUnavailable() from exc
        now = int(time.time())
        return RateLimitResult(
            allowed=True, limit=limit, remaining=limit, reset_at=now + window_seconds, retry_after=0
        )


def enforce_rate_limit(
    scope: str,
    identifier: str,
    limit: int | None = None,
    window_seconds: int | None = None,
    fail_closed: bool = True,
) -> RateLimitResult:
    result = check_rate_limit(
        scope=scope,
        identifier=identifier,
        limit=limit,
        window_seconds=window_seconds,
        fail_closed=fail_closed,
    )
    if not result.allowed:
        raise RateLimitExceeded(result=result, scope=scope)
    return result


def attach_rate_limit_headers(response, result: RateLimitResult | None) -> None:
    if result is None:
        return
    response["X-RateLimit-Limit"] = str(result.limit)
    response["X-RateLimit-Remaining"] = str(result.remaining)
    response["X-RateLimit-Reset"] = str(result.reset_at)
    if not result.allowed and result.retry_after > 0:
        response["Retry-After"] = str(result.retry_after)
