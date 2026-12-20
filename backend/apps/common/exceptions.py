"""Standardized DRF exception handling for consistent JSON error payloads."""

import logging

from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.response import Response
from rest_framework.views import exception_handler

from apps.common.rate_limiter import RateLimitExceeded, attach_rate_limit_headers

logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    """Return consistent error responses without leaking internal tracebacks."""
    if isinstance(exc, RateLimitExceeded):
        payload = {
            "error": {
                "code": "RATE_LIMIT_EXCEEDED",
                "message": "Too many requests. Please try again later.",
                "retry_after": exc.result.retry_after,
            }
        }
        response = Response(payload, status=status.HTTP_429_TOO_MANY_REQUESTS)
        attach_rate_limit_headers(response, exc.result)
        return response

    response = exception_handler(exc, context)
    if response is None:
        logger.exception("Unhandled API exception", exc_info=exc)
        return Response(
            {
                "error": {
                    "code": "INTERNAL_SERVER_ERROR",
                    "message": "An unexpected error occurred. Please try again later.",
                }
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    code = "API_ERROR"
    if isinstance(exc, APIException):
        code = str(getattr(exc, "default_code", "API_ERROR")).upper()

    detail = response.data
    message = "Request failed."
    details = None

    if isinstance(detail, dict):
        if "detail" in detail and len(detail) == 1:
            message = str(detail["detail"])
        elif "error" in detail:
            return response
        else:
            message = "Validation error."
            details = detail
    elif isinstance(detail, list):
        message = str(detail[0]) if detail else "Validation error."
        details = detail
    else:
        message = str(detail)

    error_body = {"code": code, "message": message}
    if details is not None:
        error_body["details"] = details

    response.data = {"error": error_body}
    return response
