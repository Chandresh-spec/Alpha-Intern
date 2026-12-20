"""DRF throttle integrating distributed Redis Lua rate limiting."""

from rest_framework.throttling import BaseThrottle

from apps.common.rate_limiter import enforce_rate_limit, get_client_ip


class RedisBaselineThrottle(BaseThrottle):
    """Apply baseline per-IP (anonymous) or per-user (authenticated) Lua rate limit."""

    def allow_request(self, request, view) -> bool:
        user = getattr(request, "user", None)
        if getattr(user, "is_authenticated", False):
            result = enforce_rate_limit(
                scope="auth_api",
                identifier=str(user.id),
                fail_closed=False,
            )
        else:
            result = enforce_rate_limit(
                scope="anon_api",
                identifier=get_client_ip(request),
                fail_closed=False,
            )
        request._rate_limit_result = result
        return result.allowed

    def wait(self):
        return None
