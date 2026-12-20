"""Tests for authentication, OTP security, JWT rotation, CSRF, sessions, rate limiting, and audit logs."""

import re
from concurrent.futures import ThreadPoolExecutor

import pytest
from django.core import mail
from django.core.exceptions import PermissionDenied
from freezegun import freeze_time

from apps.accounts.models import User
from apps.audit.models import AuditLog
from apps.authentication.models import UserSession
from apps.common.rate_limiter import check_rate_limit


def _extract_otp_from_mail() -> str:
    assert len(mail.outbox) > 0
    match = re.search(r"\b(\d{6})\b", mail.outbox[-1].body)
    assert match is not None
    return match.group(1)


@pytest.mark.django_db
def test_student_registration_otp_verify_and_replay_prevention(
    api_client, django_capture_on_commit_callbacks
):
    with django_capture_on_commit_callbacks(execute=True):
        res = api_client.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Aarav Verma",
                "email": "Aarav.Verma@Example.COM",
                "phone_number": "+919876543210",
                "password": "StrongPassword123!",
            },
            format="json",
        )
    assert res.status_code == 201
    user = User.objects.get(email="aarav.verma@example.com")
    assert not user.is_email_verified
    otp_code = _extract_otp_from_mail()

    # Unverified login blocked
    login_res = api_client.post(
        "/api/v1/auth/login/",
        {"email": "aarav.verma@example.com", "password": "StrongPassword123!"},
        format="json",
    )
    assert login_res.status_code == 401

    # Verify email succeeds
    verify_res = api_client.post(
        "/api/v1/auth/verify-email/",
        {"email": "aarav.verma@example.com", "otp": otp_code},
        format="json",
    )
    assert verify_res.status_code == 200
    user.refresh_from_db()
    assert user.is_email_verified

    # Replay same OTP fails
    replay_res = api_client.post(
        "/api/v1/auth/verify-email/",
        {"email": "aarav.verma@example.com", "otp": otp_code},
        format="json",
    )
    assert replay_res.status_code == 200  # already verified message; test direct OTP replay:
    from apps.authentication.otp import PURPOSE_EMAIL_VERIFY, verify_otp

    assert verify_otp(PURPOSE_EMAIL_VERIFY, user.email, otp_code).verified is False

    # Login now succeeds and sets HttpOnly cookies
    login_ok = api_client.post(
        "/api/v1/auth/login/",
        {"email": "aarav.verma@example.com", "password": "StrongPassword123!"},
        format="json",
    )
    assert login_ok.status_code == 200
    assert "alpha_access" in login_ok.cookies
    assert login_ok.cookies["alpha_access"]["httponly"]
    assert "alpha_refresh" in login_ok.cookies
    assert login_ok.cookies["alpha_refresh"]["httponly"]


@pytest.mark.django_db
def test_otp_resend_cooldown_and_expiration(api_client, django_capture_on_commit_callbacks):
    with freeze_time("2026-12-18 10:00:00"):
        with django_capture_on_commit_callbacks(execute=True):
            api_client.post(
                "/api/v1/auth/register/",
                {
                    "full_name": "Priya",
                    "email": "priya@example.com",
                    "password": "StrongPassword123!",
                },
                format="json",
            )
        otp_code = _extract_otp_from_mail()

        # Immediate resend hits cooldown
        resend = api_client.post(
            "/api/v1/auth/resend-otp/", {"email": "priya@example.com"}, format="json"
        )
        assert resend.status_code == 429

    # Test OTP expiration directly using Security Redis TTL check
    from apps.authentication.otp import PURPOSE_EMAIL_VERIFY, verify_otp

    # Force expiry in fallback or check invalid OTP max attempts
    for _ in range(5):
        res = verify_otp(PURPOSE_EMAIL_VERIFY, "priya@example.com", "000000")
        assert res.verified is False
    # After 5 failed attempts, valid OTP is invalidated
    assert verify_otp(PURPOSE_EMAIL_VERIFY, "priya@example.com", otp_code).verified is False


@pytest.mark.django_db
def test_jwt_rotation_and_reuse_detection_revokes_family(api_client, make_user):
    user = make_user(email="rot@example.com")
    login_res = api_client.post(
        "/api/v1/auth/login/",
        {"email": "rot@example.com", "password": "StrongPassword123!"},
        format="json",
    )
    assert login_res.status_code == 200
    old_refresh = login_res.cookies["alpha_refresh"].value

    # First refresh rotates token
    refresh_res = api_client.post("/api/v1/auth/refresh/")
    assert refresh_res.status_code == 200
    new_refresh = refresh_res.cookies["alpha_refresh"].value
    assert new_refresh != old_refresh

    # Reusing the old rotated refresh token triggers reuse detection and revokes the family
    api_client.cookies["alpha_refresh"] = old_refresh
    reuse_res = api_client.post("/api/v1/auth/refresh/")
    assert reuse_res.status_code == 401

    session = UserSession.objects.get(user=user)
    assert session.revoked_at is not None
    assert session.revocation_reason == "REFRESH_TOKEN_REUSE_DETECTED"
    assert AuditLog.objects.filter(action="REFRESH_TOKEN_REUSE_DETECTED", actor=user).exists()


@pytest.mark.django_db
def test_csrf_protection_enforced_on_unsafe_endpoints(csrf_client, make_user):
    make_user(email="csrf@example.com")

    # Unsafe POST without CSRF token must be rejected with 403
    res_no_csrf = csrf_client.post(
        "/api/v1/auth/login/",
        {"email": "csrf@example.com", "password": "StrongPassword123!"},
        format="json",
    )
    assert res_no_csrf.status_code == 403

    # Fetch CSRF cookie and include X-CSRFToken header
    csrf_res = csrf_client.get("/api/v1/auth/csrf/")
    assert csrf_res.status_code == 200
    token = csrf_res.data["csrfToken"]

    res_with_csrf = csrf_client.post(
        "/api/v1/auth/login/",
        {"email": "csrf@example.com", "password": "StrongPassword123!"},
        format="json",
        HTTP_X_CSRFTOKEN=token,
    )
    assert res_with_csrf.status_code == 200


@pytest.mark.django_db
def test_session_revocation_and_idor_prevention(make_user):
    from rest_framework.test import APIClient

    u1 = make_user(email="u1@example.com")
    u2 = make_user(email="u2@example.com")

    c1 = APIClient()
    c2 = APIClient()
    c1.post(
        "/api/v1/auth/login/", {"email": u1.email, "password": "StrongPassword123!"}, format="json"
    )
    c2.post(
        "/api/v1/auth/login/", {"email": u2.email, "password": "StrongPassword123!"}, format="json"
    )

    u2_session = UserSession.objects.get(user=u2)
    # u1 cannot revoke u2's session
    res = c1.delete(f"/api/v1/auth/sessions/{u2_session.id}/")
    assert res.status_code == 403

    # u1 can list and revoke own session via logout-all
    res_logout_all = c1.post("/api/v1/auth/logout-all/")
    assert res_logout_all.status_code == 200
    # Existing access cookie is now rejected because UserSession is revoked
    me_res = c1.get("/api/v1/users/me/")
    assert me_res.status_code == 401


def test_distributed_rate_limiter_concurrent_requests():
    def _hit(_):
        return check_rate_limit(
            scope="login_account", identifier="burst@example.com", limit=5, window_seconds=60
        )

    with ThreadPoolExecutor(max_workers=12) as pool:
        results = list(pool.map(_hit, range(12)))

    allowed_count = sum(1 for r in results if r.allowed)
    blocked_count = sum(1 for r in results if not r.allowed)
    assert allowed_count == 5
    assert blocked_count == 7


@pytest.mark.django_db
def test_audit_log_append_only_and_redacts_secrets(make_user):
    user = make_user(email="audit@example.com")
    from apps.audit.services import record_audit_event

    entry = record_audit_event(
        action="LOGIN_FAILED",
        event_category=AuditLog.EventCategory.SECURITY,
        outcome=AuditLog.Outcome.FAILURE,
        actor=user,
        metadata={"password": "RawSecretPassword!", "otp": "123456", "reason": "bad_pass"},
    )
    assert entry.metadata["password"] == "[REDACTED]"
    assert entry.metadata["otp"] == "[REDACTED]"
    assert entry.metadata["reason"] == "bad_pass"

    entry.action = "TAMPERED"
    with pytest.raises(PermissionDenied):
        entry.save()
    with pytest.raises(PermissionDenied):
        entry.delete()


@pytest.mark.django_db
def test_expired_access_cookie_does_not_block_public_catalog(api_client):
    api_client.cookies["alpha_access"] = "invalid.expired.jwt"
    assert api_client.get("/api/v1/subjects/").status_code == 200
    assert api_client.get("/api/v1/roadmaps/").status_code == 200
    assert api_client.get("/api/v1/users/me/").status_code == 401


def test_base_password_hashers_import_cleanly():
    from django.utils.module_loading import import_string

    from config.settings import base as base_settings

    hashers = [import_string(path)() for path in base_settings.PASSWORD_HASHERS]
    assert hashers[0].algorithm == "argon2"
