"""Cache-aside utilities with TTL jitter, stampede protection, and safe DB fallback."""

import logging
import random
from collections.abc import Callable
from typing import Any

from django.core.cache import cache
from django.db import transaction
from prometheus_client import Counter

logger = logging.getLogger(__name__)

CACHE_HITS_TOTAL = Counter("alpha_cache_hits_total", "Cache hit count", ["namespace"])
CACHE_MISSES_TOTAL = Counter("alpha_cache_misses_total", "Cache miss count", ["namespace"])
CACHE_ERRORS_TOTAL = Counter("alpha_cache_errors_total", "Cache error count", ["operation"])


def build_cache_key(namespace: str, *parts: Any) -> str:
    """Build deterministic key suffix (django-redis prepends alpha:v1:cache)."""
    cleaned = [str(p).strip().replace(" ", "_") for p in parts if p is not None]
    if cleaned:
        return f"{namespace}:{':'.join(cleaned)}"
    return namespace


def with_ttl_jitter(ttl_seconds: int, jitter_ratio: float = 0.1) -> int:
    """Add positive/negative jitter to prevent synchronized cache stampedes."""
    if ttl_seconds <= 10:
        return ttl_seconds
    delta = max(1, int(ttl_seconds * jitter_ratio))
    return max(1, ttl_seconds + random.randint(-delta, delta))  # noqa: S311


def cache_get_or_set(
    key: str,
    loader: Callable[[], Any],
    ttl_seconds: int,
    namespace: str = "general",
) -> Any:
    """Read from Redis cache with single-flight lock fallback to PostgreSQL."""
    try:
        cached = cache.get(key)
        if cached is not None:
            CACHE_HITS_TOTAL.labels(namespace=namespace).inc()
            return cached
    except Exception as exc:
        CACHE_ERRORS_TOTAL.labels(operation="get").inc()
        logger.warning("Cache read failed, falling back to DB: %s", exc)
        return loader()

    CACHE_MISSES_TOTAL.labels(namespace=namespace).inc()
    lock_key = f"lock:{key}"
    acquired_lock = False
    try:
        acquired_lock = cache.add(lock_key, "1", timeout=10)
    except Exception:
        acquired_lock = False

    try:
        if not acquired_lock:
            # Brief re-check in case another worker populated cache
            try:
                cached = cache.get(key)
                if cached is not None:
                    return cached
            except Exception as exc:
                logger.debug("Cache re-check failed: %s", exc)
        data = loader()
        try:
            cache.set(key, data, timeout=with_ttl_jitter(ttl_seconds))
        except Exception as exc:
            CACHE_ERRORS_TOTAL.labels(operation="set").inc()
            logger.warning("Cache write failed: %s", exc)
        return data
    finally:
        if acquired_lock:
            try:
                cache.delete(lock_key)
            except Exception as exc:
                logger.debug("Cache lock release failed: %s", exc)


def invalidate_cache_keys(*keys: str) -> None:
    """Delete cache keys safely after DB transaction commit."""
    non_empty = [k for k in keys if k]
    if not non_empty:
        return

    def _delete() -> None:
        try:
            cache.delete_many(non_empty)
        except Exception as exc:
            CACHE_ERRORS_TOTAL.labels(operation="delete").inc()
            logger.warning("Cache invalidation failed for %s: %s", non_empty, exc)

    connection = transaction.get_connection()
    if connection.in_atomic_block:
        transaction.on_commit(_delete)
    else:
        _delete()


def invalidate_learning_catalog_caches(
    subject_id: str | None = None, sheet_id: str | None = None
) -> None:
    """Invalidate public learning catalog caches after content mutations."""
    keys = ["subjects", "roadmaps"]
    if subject_id:
        keys.append(f"subject:{subject_id}:topics")
    if sheet_id:
        keys.append(f"sheet:{sheet_id}")
    invalidate_cache_keys(*keys)


def invalidate_user_progress_caches(user_id: str) -> None:
    """Invalidate per-user dashboard and progress summary caches."""
    invalidate_cache_keys(
        f"user:{user_id}:dashboard",
        f"user:{user_id}:progress",
    )
