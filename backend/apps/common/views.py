"""Health check and Prometheus metrics views."""

import logging

from django.db import connections
from django.http import HttpResponse, JsonResponse
from prometheus_client import CONTENT_TYPE_LATEST, generate_latest
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView

from apps.common.redis_clients import get_broker_redis, get_cache_redis, get_security_redis

logger = logging.getLogger(__name__)


class LivenessView(APIView):
    """Lightweight liveness check confirming process responsiveness."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return JsonResponse({"status": "alive"}, status=200)


class ReadinessView(APIView):
    """Readiness probe checking PostgreSQL and isolated Redis instances with bounded timeouts."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        checks = {}
        overall_ok = True

        # PostgreSQL check
        try:
            with connections["default"].cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()
            checks["postgres"] = "ok"
        except Exception as exc:
            logger.error("Readiness check failed for postgres: %s", exc)
            checks["postgres"] = "unavailable"
            overall_ok = False

        # Security Redis (mandatory for OTP and rate limiting)
        try:
            get_security_redis().ping()
            checks["redis_security"] = "ok"
        except Exception as exc:
            logger.error("Readiness check failed for redis_security: %s", exc)
            checks["redis_security"] = "unavailable"
            overall_ok = False

        # Broker Redis (mandatory for background tasks)
        try:
            get_broker_redis().ping()
            checks["redis_broker"] = "ok"
        except Exception as exc:
            logger.error("Readiness check failed for redis_broker: %s", exc)
            checks["redis_broker"] = "unavailable"
            overall_ok = False

        # Cache Redis (degraded allowed because DB fallback exists)
        try:
            get_cache_redis().ping()
            checks["redis_cache"] = "ok"
        except Exception as exc:
            logger.warning("Readiness check degraded for redis_cache: %s", exc)
            checks["redis_cache"] = "degraded"

        status_code = 200 if overall_ok else 503
        return JsonResponse(
            {"status": "ready" if overall_ok else "unready", "checks": checks},
            status=status_code,
        )


class MetricsView(APIView):
    """Prometheus scrape endpoint (restricted behind Nginx internal network in production)."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return HttpResponse(generate_latest(), content_type=CONTENT_TYPE_LATEST)
