"""Periodic Celery tasks for platform statistics cache warming."""

from celery import shared_task
from django.core.cache import cache

from apps.common.cache import with_ttl_jitter
from apps.dashboard.selectors import compute_platform_statistics


@shared_task
def refresh_platform_statistics_cache():
    stats = compute_platform_statistics()
    try:
        cache.set("platform:statistics", stats, timeout=with_ttl_jitter(300))
    except Exception as exc:
        import logging

        logging.getLogger(__name__).warning("Failed to warm platform statistics cache: %s", exc)
    return {"refreshed": True}
