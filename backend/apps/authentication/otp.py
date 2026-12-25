"""Redis-backed cryptographically secure OTP issuance and atomic Lua verification."""

import hashlib
import hmac
import logging
import secrets
from dataclasses import dataclass

from django.conf import settings
from redis.exceptions import RedisError

from apps.common.rate_limiter import SecurityBackendUnavailable, hash_identifier
from apps.common.redis_clients import get_security_redis

logger = logging.getLogger(__name__)

PURPOSE_EMAIL_VERIFY = "email_verify"
PURPOSE_PASSWORD_RESET = "password_reset"  # noqa: S105
PURPOSE_LOGIN = "login"

ISSUE_OTP_LUA = """
local otp_key = KEYS[1]
local cooldown_key = KEYS[2]
local hourly_key = KEYS[3]

local new_hash = ARGV[1]
local expiry_sec = tonumber(ARGV[2])
local cooldown_sec = tonumber(ARGV[3])
local hourly_limit = tonumber(ARGV[4])

local cooldown_ttl = redis.call('TTL', cooldown_key)
if cooldown_ttl > 0 then
    return {0, 'COOLDOWN', cooldown_ttl}
end

local current_hourly = tonumber(redis.call('GET', hourly_key) or '0')
if current_hourly >= hourly_limit then
    local hourly_ttl = redis.call('TTL', hourly_key)
    return {0, 'HOURLY_LIMIT', math.max(1, hourly_ttl)}
end

-- Replace/invalidate previous OTP atomically without resetting hourly counter
redis.call('DEL', otp_key)
redis.call('HSET', otp_key, 'hash', new_hash, 'attempts', 0)
redis.call('EXPIRE', otp_key, expiry_sec)

redis.call('SET', cooldown_key, '1', 'EX', cooldown_sec)

local updated_hourly = redis.call('INCR', hourly_key)
if updated_hourly == 1 then
    redis.call('EXPIRE', hourly_key, 3600)
end

return {1, 'ISSUED', expiry_sec}
"""

VERIFY_OTP_LUA = """
local otp_key = KEYS[1]
local submitted_hash = ARGV[1]
local max_attempts = tonumber(ARGV[2])

local exists = redis.call('EXISTS', otp_key)
if exists == 0 then
    return {0, 'EXPIRED_OR_INVALID', 0}
end

local stored_hash = redis.call('HGET', otp_key, 'hash')
local attempts = tonumber(redis.call('HGET', otp_key, 'attempts') or '0')

if attempts >= max_attempts then
    redis.call('DEL', otp_key)
    return {0, 'MAX_ATTEMPTS', 0}
end

local next_attempts = redis.call('HINCRBY', otp_key, 'attempts', 1)

if stored_hash == submitted_hash then
    redis.call('DEL', otp_key)
    return {1, 'VERIFIED', 0}
end

if next_attempts >= max_attempts then
    redis.call('DEL', otp_key)
    return {0, 'MAX_ATTEMPTS', 0}
end

return {0, 'INVALID', max_attempts - next_attempts}
"""


@dataclass(frozen=True)
class OTPIssueResult:
    issued: bool
    reason: str
    retry_after: int
    otp_code: str | None = None


@dataclass(frozen=True)
class OTPVerifyResult:
    verified: bool
    reason: str
    attempts_remaining: int


def generate_otp_code() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def compute_otp_hmac(purpose: str, email: str, otp_code: str) -> str:
    normalized_email = email.strip().lower()
    message = f"{purpose}:{normalized_email}:{otp_code}".encode()
    secret = settings.OTP_HMAC_SECRET.encode("utf-8")
    return hmac.new(secret, message, hashlib.sha256).hexdigest()


def _otp_keys(purpose: str, email: str) -> tuple[str, str, str]:
    id_hash = hash_identifier(email)
    otp_key = f"alpha:v1:otp:{purpose}:{id_hash}"
    cooldown_key = f"alpha:v1:otp:cooldown:{purpose}:{id_hash}"
    hourly_key = f"alpha:v1:otp:hourly:{purpose}:{id_hash}"
    return otp_key, cooldown_key, hourly_key


def issue_otp(purpose: str, email: str) -> OTPIssueResult:
    """Issue a new 6-digit OTP atomically, enforcing cooldown and hourly send limits."""
    otp_code = generate_otp_code()
    otp_hash = compute_otp_hmac(purpose, email, otp_code)
    otp_key, cooldown_key, hourly_key = _otp_keys(purpose, email)

    try:
        client = get_security_redis()
        res = client.eval(
            ISSUE_OTP_LUA,
            3,
            otp_key,
            cooldown_key,
            hourly_key,
            otp_hash,
            settings.OTP_EXPIRY_SECONDS,
            settings.OTP_RESEND_COOLDOWN_SECONDS,
            settings.OTP_HOURLY_LIMIT,
        )
        ok = bool(int(res[0]))
        reason = res[1].decode("utf-8") if isinstance(res[1], bytes) else str(res[1])
        retry_after = int(res[2])
        if not ok:
            return OTPIssueResult(
                issued=False, reason=reason, retry_after=retry_after, otp_code=None
            )
        return OTPIssueResult(issued=True, reason=reason, retry_after=0, otp_code=otp_code)
    except RedisError as exc:
        logger.error("Security Redis unavailable during OTP issuance: %s", exc)
        raise SecurityBackendUnavailable() from exc


def verify_otp(purpose: str, email: str, otp_code: str) -> OTPVerifyResult:
    """Atomically verify and consume an OTP with attempt tracking."""
    submitted_hash = compute_otp_hmac(purpose, email, otp_code.strip())
    otp_key, _, _ = _otp_keys(purpose, email)

    try:
        client = get_security_redis()
        res = client.eval(
            VERIFY_OTP_LUA,
            1,
            otp_key,
            submitted_hash,
            settings.OTP_MAX_ATTEMPTS,
        )
        ok = bool(int(res[0]))
        reason = res[1].decode("utf-8") if isinstance(res[1], bytes) else str(res[1])
        remaining = int(res[2])
        return OTPVerifyResult(verified=ok, reason=reason, attempts_remaining=remaining)
    except RedisError as exc:
        logger.error("Security Redis unavailable during OTP verification: %s", exc)
        raise SecurityBackendUnavailable() from exc


CONSUME_REG_VERIFIED_LUA = """
local reg_token_key = KEYS[1]
local expected_hash = ARGV[1]

local stored_hash = redis.call('GET', reg_token_key)
if not stored_hash then
    return 0
end

if stored_hash == expected_hash then
    redis.call('DEL', reg_token_key)
    return 1
end

return 0
"""


def _reg_token_key(email: str) -> str:
    return f"alpha:v1:reg_verified:{hash_identifier(email)}"


def _compute_reg_token_hmac(email: str, token: str) -> str:
    normalized_email = email.strip().lower()
    message = f"reg_verified:{normalized_email}:{token}".encode()
    secret = settings.OTP_HMAC_SECRET.encode("utf-8")
    return hmac.new(secret, message, hashlib.sha256).hexdigest()


def issue_registration_token(email: str, ttl_seconds: int = 900) -> str:
    """Issue a short-lived single-use token proving email OTP was verified prior to profile creation."""
    token = secrets.token_urlsafe(32)
    token_hash = _compute_reg_token_hmac(email, token)
    key = _reg_token_key(email)
    try:
        client = get_security_redis()
        client.set(key, token_hash, ex=ttl_seconds)
        return token
    except RedisError as exc:
        logger.error("Security Redis unavailable during registration token issuance: %s", exc)
        raise SecurityBackendUnavailable() from exc


def verify_registration_token(email: str, token: str) -> bool:
    """Check without consuming whether a registration token matches Redis."""
    if not token:
        return False
    expected_hash = _compute_reg_token_hmac(email, token.strip())
    key = _reg_token_key(email)
    try:
        client = get_security_redis()
        raw = client.get(key)
        if not raw:
            return False
        stored = raw.decode("utf-8") if isinstance(raw, bytes) else str(raw)
        return hmac.compare_digest(stored, expected_hash)
    except RedisError as exc:
        logger.error("Security Redis unavailable during registration token check: %s", exc)
        raise SecurityBackendUnavailable() from exc


def consume_registration_token(email: str, token: str) -> bool:
    """Atomically verify and consume a prior-email-verification registration token."""
    if not token:
        return False
    expected_hash = _compute_reg_token_hmac(email, token.strip())
    key = _reg_token_key(email)
    try:
        client = get_security_redis()
        return bool(int(client.eval(CONSUME_REG_VERIFIED_LUA, 1, key, expected_hash)))
    except RedisError as exc:
        logger.error("Security Redis unavailable during registration token consumption: %s", exc)
        raise SecurityBackendUnavailable() from exc
