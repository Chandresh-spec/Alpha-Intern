"""Test settings for Alpha Intern."""

import os

from .base import *  # noqa: F403

DEBUG = False
SECRET_KEY = "test-only-secret-key-not-used-in-production-00000000"  # noqa: S105
JWT_SIGNING_KEY = "test-only-jwt-signing-key-not-used-in-production-000"
OTP_HMAC_SECRET = "test-only-otp-hmac-secret-00000000"  # noqa: S105
SIMPLE_JWT["SIGNING_KEY"] = JWT_SIGNING_KEY  # noqa: F405

# Use fast hasher in tests for speed unless testing Argon2 explicitly
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
    "django.contrib.auth.hashers.Argon2PasswordHasher",
]

EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
CELERY_TASK_ALWAYS_EAGER = True
CELERY_TASK_EAGER_PROPAGATES = True
DUMMY_PAYMENTS_ENABLED = True
ENABLE_API_DOCS = True

# Allow tests to point to real PostgreSQL/Redis via env or fallback safely when not running inside Docker
if os.environ.get("TEST_USE_SQLITE", "0") == "1":
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": ":memory:",
        }
    }

if os.environ.get("TEST_REDIS_URL"):
    REDIS_CACHE_URL = os.environ["TEST_REDIS_URL"]
    REDIS_SECURITY_URL = os.environ["TEST_REDIS_URL"]
    CACHES["default"]["LOCATION"] = REDIS_CACHE_URL  # noqa: F405
