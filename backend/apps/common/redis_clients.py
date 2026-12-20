"""Dedicated Redis client getters separated by workload role."""

import logging
from functools import lru_cache

import redis
from django.conf import settings

logger = logging.getLogger(__name__)


@lru_cache(maxsize=4)
def _build_client(url: str, socket_timeout: float = 1.5) -> redis.Redis:
    return redis.Redis.from_url(
        url,
        decode_responses=False,
        socket_connect_timeout=socket_timeout,
        socket_timeout=socket_timeout,
        health_check_interval=30,
    )


def get_security_redis() -> redis.Redis:
    """Return Redis client for security-sensitive operations (OTP, rate limiting)."""
    return _build_client(settings.REDIS_SECURITY_URL, socket_timeout=1.5)


def get_cache_redis() -> redis.Redis:
    """Return Redis client for evictable application cache."""
    return _build_client(settings.REDIS_CACHE_URL, socket_timeout=1.0)


def get_broker_redis() -> redis.Redis:
    """Return Redis client for broker readiness checks."""
    return _build_client(settings.REDIS_BROKER_URL, socket_timeout=1.5)
