"""Structured logging filters and context helpers."""

import contextvars
import logging
import re
from typing import Any

_request_id_ctx: contextvars.ContextVar[str] = contextvars.ContextVar("request_id", default="-")
_user_id_ctx: contextvars.ContextVar[str] = contextvars.ContextVar("user_id", default="-")

SENSITIVE_KEYS = {
    "password",
    "password_hash",
    "new_password",
    "old_password",
    "otp",
    "otp_code",
    "token",
    "access",
    "refresh",
    "access_token",
    "refresh_token",
    "authorization",
    "cookie",
    "set-cookie",
    "secret",
    "card_number",
    "cvv",
    "upi_id",
}

BEARER_RE = re.compile(r"(Bearer\s+)[A-Za-z0-9\-_\.]+", re.IGNORECASE)


def set_log_context(request_id: str, user_id: str = "-") -> None:
    _request_id_ctx.set(request_id)
    _user_id_ctx.set(user_id)


def get_request_id() -> str:
    return _request_id_ctx.get()


def sanitize_dict(data: Any) -> Any:
    """Recursively redact sensitive keys from dictionaries/lists before logging or auditing."""
    if isinstance(data, dict):
        sanitized = {}
        for k, v in data.items():
            if str(k).lower() in SENSITIVE_KEYS:
                sanitized[k] = "[REDACTED]"
            else:
                sanitized[k] = sanitize_dict(v)
        return sanitized
    if isinstance(data, list):
        return [sanitize_dict(item) for item in data]
    if isinstance(data, str):
        return BEARER_RE.sub(r"\1[REDACTED]", data)
    return data


class CorrelationIDFilter(logging.Filter):
    """Attach correlation ID, user ID, and default structured fields to log records."""

    def filter(self, record: logging.LogRecord) -> bool:
        record.service = getattr(record, "service", "alpha-intern-backend")
        record.request_id = getattr(record, "request_id", _request_id_ctx.get())
        record.user_id = getattr(record, "user_id", _user_id_ctx.get())
        record.method = getattr(record, "method", "-")
        record.path = getattr(record, "path", "-")
        record.status_code = getattr(record, "status_code", "-")
        record.duration_ms = getattr(record, "duration_ms", "-")
        return True


class SensitiveDataRedactionFilter(logging.Filter):
    """Redact potential bearer tokens or secrets from log messages and structured data."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = BEARER_RE.sub(r"\1[REDACTED]", record.msg)
            if "otp_code" in record.msg:
                record.msg = re.sub(
                    r"(['\"]otp_code['\"]\s*:\s*['\"])[^'\"]+(['\"])",
                    r"\1[REDACTED]\2",
                    record.msg,
                )
        data = getattr(record, "data", None)
        if isinstance(data, dict):
            record.data = sanitize_dict(data)
        return True
