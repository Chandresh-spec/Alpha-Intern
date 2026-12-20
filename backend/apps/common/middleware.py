"""Correlation ID and structured request logging middleware."""

import logging
import time
import uuid

from prometheus_client import Counter, Histogram

from apps.common.logging import set_log_context

logger = logging.getLogger("apps.http")

HTTP_REQUESTS_TOTAL = Counter(
    "alpha_http_requests_total",
    "Total HTTP requests processed",
    ["method", "status_class"],
)
HTTP_REQUEST_DURATION_SECONDS = Histogram(
    "alpha_http_request_duration_seconds",
    "HTTP request duration in seconds",
    ["method"],
)
HTTP_429_TOTAL = Counter(
    "alpha_http_429_total",
    "Total HTTP 429 rate limit responses",
    ["scope"],
)


class CorrelationIDMiddleware:
    """Propagate or generate X-Request-ID for cross-service tracing."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        incoming_id = request.headers.get("X-Request-ID", "").strip()
        request_id = incoming_id[:64] if incoming_id else str(uuid.uuid4())
        request.request_id = request_id
        set_log_context(request_id=request_id, user_id="-")
        response = self.get_response(request)
        response["X-Request-ID"] = request_id
        return response


class StructuredRequestLoggingMiddleware:
    """Emit structured operational logs and Prometheus metrics per HTTP request."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        start = time.monotonic()
        response = self.get_response(request)
        duration_seconds = time.monotonic() - start
        duration_ms = round(duration_seconds * 1000, 2)

        user = getattr(request, "user", None)
        user_id = str(user.id) if getattr(user, "is_authenticated", False) else "-"
        request_id = getattr(request, "request_id", "-")
        set_log_context(request_id=request_id, user_id=user_id)

        status_code = response.status_code
        status_class = f"{status_code // 100}xx"
        HTTP_REQUESTS_TOTAL.labels(method=request.method, status_class=status_class).inc()
        HTTP_REQUEST_DURATION_SECONDS.labels(method=request.method).observe(duration_seconds)

        if not request.path.startswith("/health/"):
            logger.info(
                "http_request",
                extra={
                    "request_id": request_id,
                    "user_id": user_id,
                    "method": request.method,
                    "path": request.path,
                    "status_code": status_code,
                    "duration_ms": duration_ms,
                },
            )
        return response
