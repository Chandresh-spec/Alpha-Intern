"""Shared pytest fixtures for Alpha Intern backend test suite."""

import threading
import time
from collections import defaultdict

import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.accounts.services import sync_user_role_group


class InMemorySecurityRedis:
    """Thread-safe fallback simulating our exact Redis Lua scripts when no Redis server is reachable."""

    def __init__(self):
        self._lock = threading.Lock()
        self._hashes: dict[str, dict[str, str | int]] = {}
        self._kv: dict[str, tuple[str, float]] = {}
        self._zsets: dict[str, list[tuple[float, str]]] = defaultdict(list)
        self._seqs: dict[str, int] = defaultdict(int)

    def _cleanup_kv(self, key: str):
        item = self._kv.get(key)
        if item and item[1] <= time.time():
            self._kv.pop(key, None)

    def ping(self):
        return True

    def get(self, key: str):
        with self._lock:
            self._cleanup_kv(key)
            item = self._kv.get(key)
            return item[0] if item else None

    def set(self, key: str, value: str, ex: int | None = None):
        with self._lock:
            exp = time.time() + ex if ex else float("inf")
            self._kv[key] = (value, exp)
        return True

    def flushdb(self):
        with self._lock:
            self._hashes.clear()
            self._kv.clear()
            self._zsets.clear()
            self._seqs.clear()

    def eval(self, script: str, numkeys: int, *args):
        with self._lock:
            keys = args[:numkeys]
            argv = args[numkeys:]

            if "ZREMRANGEBYSCORE" in script:
                key, seq_key = keys[0], keys[1]
                now_ms = float(argv[0])
                window_ms = float(argv[1])
                limit = int(argv[2])
                cutoff = now_ms - window_ms
                entries = [(s, m) for s, m in self._zsets[key] if s > cutoff]
                self._zsets[key] = entries
                current = len(entries)
                if current >= limit:
                    oldest_score = min(s for s, _ in entries) if entries else now_ms
                    reset_ms = oldest_score + window_ms
                    retry_after = max(1, int((reset_ms - now_ms + 999) // 1000))
                    return [0, current, 0, int(reset_ms // 1000), retry_after]
                self._seqs[seq_key] += 1
                self._zsets[key].append((now_ms, f"{int(now_ms)}:{self._seqs[seq_key]}"))
                return [1, current + 1, limit - (current + 1), int((now_ms + window_ms) // 1000), 0]

            if "ISSUE_OTP" in script or "cooldown_key" in script:
                otp_key, cooldown_key, hourly_key = keys[0], keys[1], keys[2]
                new_hash = str(argv[0])
                expiry_sec = int(argv[1])
                cooldown_sec = int(argv[2])
                hourly_limit = int(argv[3])

                self._cleanup_kv(cooldown_key)
                if cooldown_key in self._kv:
                    ttl = max(1, int(self._kv[cooldown_key][1] - time.time()))
                    return [0, b"COOLDOWN", ttl]

                self._cleanup_kv(hourly_key)
                cur_hourly = int(self._kv.get(hourly_key, ("0", 0))[0])
                if cur_hourly >= hourly_limit:
                    ttl = max(1, int(self._kv[hourly_key][1] - time.time()))
                    return [0, b"HOURLY_LIMIT", ttl]

                self._hashes[otp_key] = {
                    "hash": new_hash,
                    "attempts": 0,
                    "expires_at": time.time() + expiry_sec,
                }
                self._kv[cooldown_key] = ("1", time.time() + cooldown_sec)
                existing_exp = (
                    self._kv[hourly_key][1] if hourly_key in self._kv else (time.time() + 3600)
                )
                self._kv[hourly_key] = (str(cur_hourly + 1), existing_exp)
                return [1, b"ISSUED", expiry_sec]

            if "HINCRBY" in script:
                otp_key = keys[0]
                submitted_hash = str(argv[0])
                max_attempts = int(argv[1])
                entry = self._hashes.get(otp_key)
                if not entry or float(entry["expires_at"]) <= time.time():
                    self._hashes.pop(otp_key, None)
                    return [0, b"EXPIRED_OR_INVALID", 0]
                if int(entry["attempts"]) >= max_attempts:
                    self._hashes.pop(otp_key, None)
                    return [0, b"MAX_ATTEMPTS", 0]
                entry["attempts"] = int(entry["attempts"]) + 1
                if entry["hash"] == submitted_hash:
                    self._hashes.pop(otp_key, None)
                    return [1, b"VERIFIED", 0]
                if int(entry["attempts"]) >= max_attempts:
                    self._hashes.pop(otp_key, None)
                    return [0, b"MAX_ATTEMPTS", 0]
                return [0, b"INVALID", max_attempts - int(entry["attempts"])]

            if "reg_token_key" in script:
                reg_token_key = keys[0]
                expected_hash = str(argv[0])
                self._cleanup_kv(reg_token_key)
                item = self._kv.get(reg_token_key)
                if item and item[0] == expected_hash:
                    self._kv.pop(reg_token_key, None)
                    return 1
                return 0

            raise NotImplementedError("Unsupported Lua script in fallback")


_FALLBACK_REDIS = InMemorySecurityRedis()


@pytest.fixture(autouse=True)
def reset_caches_and_redis(monkeypatch, settings):
    """Use real Redis if TEST_REDIS_URL is configured; otherwise use thread-safe fallback."""
    import os

    if os.environ.get("TEST_REDIS_URL"):
        from apps.common.redis_clients import get_security_redis

        client = get_security_redis()
        client.flushdb()
        cache.clear()
        yield
        client.flushdb()
        cache.clear()
    else:
        settings.CACHES = {
            "default": {
                "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
                "LOCATION": "alpha-test-cache",
            }
        }
        _FALLBACK_REDIS.flushdb()
        monkeypatch.setattr("apps.common.rate_limiter.get_security_redis", lambda: _FALLBACK_REDIS)
        monkeypatch.setattr("apps.authentication.otp.get_security_redis", lambda: _FALLBACK_REDIS)
        cache.clear()
        yield
        _FALLBACK_REDIS.flushdb()
        cache.clear()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def csrf_client():
    return APIClient(enforce_csrf_checks=True)


@pytest.fixture
def make_user(db):
    def _create(
        email="student@example.com",
        full_name="Test Student",
        password="StrongPassword123!",
        role=User.Role.STUDENT,
        is_email_verified=True,
        can_publish_content=False,
        account_status=User.AccountStatus.ACTIVE,
    ):
        user = User.objects.create_user(
            email=email,
            password=password,
            role=role,
            is_email_verified=is_email_verified,
            can_publish_content=can_publish_content,
            account_status=account_status,
            is_staff=role in {User.Role.ADMIN, User.Role.SUPER_ADMIN},
            is_superuser=role == User.Role.SUPER_ADMIN,
        )
        sync_user_role_group(user)
        return user

    return _create
