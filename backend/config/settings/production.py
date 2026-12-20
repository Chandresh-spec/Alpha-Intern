"""Production settings for Alpha Intern. Fails fast if mandatory secrets are missing."""

import os

from django.core.exceptions import ImproperlyConfigured

from .base import *  # noqa: F403
from .base import env_bool


def _require_secret(name: str, min_len: int = 32) -> str:
    val = os.environ.get(name, "").strip()
    insecure_markers = ("replace-with", "change-me", "dev-insecure", "secret")
    if not val or len(val) < min_len or any(m in val.lower() for m in insecure_markers):
        raise ImproperlyConfigured(
            f"Production requires a strong {name} (min {min_len} chars, non-placeholder)."
        )
    return val


DEBUG = False
SECRET_KEY = _require_secret("DJANGO_SECRET_KEY", min_len=32)
JWT_SIGNING_KEY = _require_secret("JWT_SIGNING_KEY", min_len=32)
OTP_HMAC_SECRET = _require_secret("OTP_HMAC_SECRET", min_len=24)

SIMPLE_JWT["SIGNING_KEY"] = JWT_SIGNING_KEY  # noqa: F405

if "*" in ALLOWED_HOSTS:  # noqa: F405
    raise ImproperlyConfigured("ALLOWED_HOSTS must not contain '*' in production.")

# HTTPS & Security Hardening
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
USE_X_FORWARDED_HOST = True
SECURE_SSL_REDIRECT = env_bool("SECURE_SSL_REDIRECT", False)  # Nginx handles HTTP->HTTPS
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
AUTH_COOKIE_SECURE = True
AUTH_COOKIE_SAMESITE = os.environ.get("AUTH_COOKIE_SAMESITE", "Lax")
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"
SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"

# Restrict docs & dummy payments in production by default
ENABLE_API_DOCS = env_bool("ENABLE_API_DOCS", False)
DUMMY_PAYMENTS_ENABLED = env_bool("DUMMY_PAYMENTS_ENABLED", False)
RATE_LIMIT_FAIL_OPEN_ON_CACHE = False
