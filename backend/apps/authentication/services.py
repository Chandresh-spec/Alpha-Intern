"""Authentication, OTP verification, JWT rotation, and session management services."""

import hashlib
import logging
import uuid
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.utils import timezone
from rest_framework import exceptions
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User, UserManager
from apps.accounts.services import sync_user_related_profiles, sync_user_role_group
from apps.audit.models import AuditLog
from apps.audit.services import record_audit_event
from apps.authentication.models import RotatedRefreshToken, UserSession
from apps.authentication.otp import (
    PURPOSE_EMAIL_VERIFY,
    PURPOSE_LOGIN,
    PURPOSE_PASSWORD_RESET,
    consume_registration_token,
    issue_otp,
    issue_registration_token,
    verify_otp,
    verify_registration_token,
)
from apps.authentication.tasks import send_otp_email
from apps.common.cache import invalidate_cache_keys
from apps.common.models import OutboxEvent
from apps.common.rate_limiter import (
    RateLimitExceeded,
    RateLimitResult,
    enforce_rate_limit,
    get_client_ip,
)

logger = logging.getLogger(__name__)


def _hash_token_identifier(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def _extract_device_info(user_agent: str) -> str:
    ua = (user_agent or "").lower()
    if "mobile" in ua or "android" in ua or "iphone" in ua:
        return "Mobile Browser"
    if "playwright" in ua or "headless" in ua:
        return "Automated Browser"
    if "curl" in ua or "python" in ua:
        return "API Client"
    return "Desktop Browser"


def _build_session_tokens(user: User, session: UserSession) -> tuple[str, str, str]:
    """Generate access and refresh JWTs bound to the persistent session and family."""
    refresh = RefreshToken.for_user(user)
    refresh["sid"] = str(session.id)
    refresh["fid"] = str(session.token_family_id)
    access = refresh.access_token
    access["sid"] = str(session.id)
    access["role"] = user.role
    return str(access), str(refresh), str(refresh["jti"])


def _issue_otp_or_raise(purpose: str, email: str, scope: str = "otp_send"):
    otp_result = issue_otp(purpose, email)
    if not otp_result.issued:
        raise RateLimitExceeded(
            result=RateLimitResult(
                allowed=False,
                limit=settings.OTP_HOURLY_LIMIT,
                remaining=0,
                reset_at=int(timezone.now().timestamp()) + otp_result.retry_after,
                retry_after=otp_result.retry_after,
            ),
            scope=scope,
        )
    return otp_result


def send_registration_otp(*, email: str, request=None) -> dict:
    """Step 1 of email-first onboarding: validate email availability and send 6-digit OTP."""
    ip = get_client_ip(request) if request else "127.0.0.1"
    enforce_rate_limit("login_ip", ip)

    normalized_email = UserManager.normalize_email_address(email)
    existing = User.objects.select_related("profile").filter(email=normalized_email).first()
    if existing and existing.is_email_verified:
        raise exceptions.ValidationError(
            {"detail": "Unable to register with the provided email address."}
        )

    otp_result = _issue_otp_or_raise(PURPOSE_EMAIL_VERIFY, normalized_email, scope="otp_send")
    send_otp_email.apply_async(
        kwargs={
            "email": normalized_email,
            "otp_code": otp_result.otp_code,
            "purpose": PURPOSE_EMAIL_VERIFY,
            "full_name": existing.get_display_name() if existing else "Student",
        },
        kwargsrepr="{'email': '[REDACTED]', 'otp_code': '[REDACTED]', 'purpose': 'email_verify'}",
    )
    return {
        "message": "Verification code sent. Please check your email.",
        "expires_in": settings.OTP_EXPIRY_SECONDS,
        "resend_cooldown": settings.OTP_RESEND_COOLDOWN_SECONDS,
    }


def verify_registration_otp(*, email: str, otp_code: str, request=None) -> dict:
    """Step 2 of email-first onboarding: verify OTP and return short-lived completion token."""
    normalized_email = UserManager.normalize_email_address(email)
    existing = User.objects.filter(email=normalized_email).first()
    if existing and existing.is_email_verified:
        raise exceptions.ValidationError(
            {"detail": "Unable to register with the provided email address."}
        )

    result = verify_otp(PURPOSE_EMAIL_VERIFY, normalized_email, otp_code)
    if not result.verified:
        record_audit_event(
            action="EMAIL_VERIFIED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.FAILURE,
            actor=existing,
            request=request,
            target_object_type="User",
            target_object_id=existing.id if existing else "",
            metadata={"reason": result.reason, "stage": "pre_registration"},
        )
        raise exceptions.ValidationError({"detail": "Invalid or expired verification code."})

    token = issue_registration_token(normalized_email)
    return {
        "message": "Email verified! Complete your academic and personal details.",
        "verification_token": token,
        "expires_in": 900,
    }


def complete_student_registration(*, data: dict, request=None) -> tuple[User, str, str]:
    """Step 3 of email-first onboarding: consume verified token, create active student, and issue session."""
    ip = get_client_ip(request) if request else "127.0.0.1"
    enforce_rate_limit("register_ip", ip)

    normalized_email = UserManager.normalize_email_address(data["email"])
    existing = User.objects.filter(email=normalized_email).first()
    if existing and existing.is_email_verified:
        raise exceptions.ValidationError(
            {"detail": "Unable to register with the provided email address."}
        )

    if not verify_registration_token(normalized_email, data["verification_token"]):
        raise exceptions.ValidationError(
            {
                "detail": "Email verification session expired or invalid. Please verify your email OTP again."
            }
        )

    first_name = data["first_name"].strip()
    last_name = data["last_name"].strip()
    full_name = f"{first_name} {last_name}".strip()
    phone_number = data.get("phone_number") or None

    candidate_user = existing or User(email=normalized_email)
    try:
        validate_password(data["password"], user=candidate_user)
    except DjangoValidationError as exc:
        raise exceptions.ValidationError({"password": list(exc.messages)}) from exc

    with transaction.atomic():
        if not consume_registration_token(normalized_email, data["verification_token"]):
            raise exceptions.ValidationError(
                {
                    "detail": "Email verification session expired or invalid. Please verify your email OTP again."
                }
            )

        if existing:
            user = existing
        else:
            user = User(email=normalized_email, role=User.Role.STUDENT)

        user.is_email_verified = True
        user.account_status = User.AccountStatus.ACTIVE
        user.set_password(data["password"])
        user.save()
        sync_user_related_profiles(
            user,
            profile_data={
                "first_name": first_name,
                "last_name": last_name,
                "phone_number": phone_number,
                "timezone": data.get("timezone") or "Asia/Kolkata",
                "bio": "",
            },
            student_data={
                "target_role": (data.get("target_role") or "").strip(),
                "college": data["college"].strip(),
                "current_education": data["current_education"].strip(),
                "degree_branch": (data.get("degree_branch") or "").strip(),
                "graduation_year": data.get("graduation_year"),
            },
            address_data={
                "address": data["address"].strip(),
                "city": data["city"].strip(),
                "state": data["state"].strip(),
                "pincode": (data.get("pincode") or "").strip(),
            },
        )
        sync_user_role_group(user)

        session, access_token, refresh_token = _create_session_for_user(
            user, ip=ip, request=request
        )

        OutboxEvent.objects.create(
            event_type="WELCOME_EMAIL",
            payload={"email": user.email, "full_name": full_name},
        )
        record_audit_event(
            action="USER_REGISTERED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.SUCCESS,
            actor=user,
            request=request,
            session_id=session.id,
            target_object_type="User",
            target_object_id=user.id,
        )
        record_audit_event(
            action="EMAIL_VERIFIED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.SUCCESS,
            actor=user,
            request=request,
            session_id=session.id,
            target_object_type="User",
            target_object_id=user.id,
        )
        invalidate_cache_keys("platform:statistics")

    user = User.objects.select_related("profile", "student_profile", "address_info").get(pk=user.pk)
    return user, access_token, refresh_token


def register_student(
    *,
    full_name: str,
    email: str,
    password: str,
    phone_number=None,
    request=None,
) -> dict:
    """Register a student account in unverified state and send an email OTP."""
    ip = get_client_ip(request) if request else "127.0.0.1"
    enforce_rate_limit("register_ip", ip)

    normalized_email = UserManager.normalize_email_address(email)
    existing = User.objects.filter(email=normalized_email).first()

    if existing and existing.is_email_verified:
        # Generic response prevents email enumeration while blocking duplicate verified accounts
        raise exceptions.ValidationError(
            {"detail": "Unable to register with the provided email address."}
        )

    otp_result = issue_otp(PURPOSE_EMAIL_VERIFY, normalized_email)
    if not otp_result.issued:
        raise RateLimitExceeded(
            result=RateLimitResult(
                allowed=False,
                limit=settings.OTP_HOURLY_LIMIT,
                remaining=0,
                reset_at=int(timezone.now().timestamp()) + otp_result.retry_after,
                retry_after=otp_result.retry_after,
            ),
            scope="otp_send",
        )

    with transaction.atomic():
        if existing:
            user = existing
            user.set_password(password)
            user.save()
        else:
            user = User.objects.create_user(
                email=normalized_email,
                password=password,
                role=User.Role.STUDENT,
                is_email_verified=False,
                account_status=User.AccountStatus.ACTIVE,
            )
            sync_user_role_group(user)

        parts = full_name.strip().split(" ", 1) if full_name else ["", ""]
        profile_defaults = {
            "first_name": parts[0][:75],
            "last_name": parts[1][:75] if len(parts) > 1 else "",
            "timezone": "Asia/Kolkata",
            "bio": "",
        }
        if phone_number:
            profile_defaults["phone_number"] = phone_number
        sync_user_related_profiles(
            user,
            profile_data=profile_defaults,
            student_data={} if not hasattr(user, "student_profile") else None,
        )

        record_audit_event(
            action="USER_REGISTERED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.SUCCESS,
            actor=user,
            request=request,
            target_object_type="User",
            target_object_id=user.id,
        )

        transaction.on_commit(
            lambda: send_otp_email.apply_async(
                kwargs={
                    "email": user.email,
                    "otp_code": otp_result.otp_code,
                    "purpose": PURPOSE_EMAIL_VERIFY,
                    "full_name": full_name.strip() or "Student",
                },
                kwargsrepr="{'email': '[REDACTED]', 'otp_code': '[REDACTED]', 'purpose': 'email_verify'}",
            )
        )

    return {
        "message": "Registration successful. Please check your email for the 6-digit verification code."
    }


def verify_student_email(*, email: str, otp_code: str, request=None) -> dict:
    normalized_email = UserManager.normalize_email_address(email)
    user = User.objects.select_related("profile").filter(email=normalized_email).first()
    if not user:
        raise exceptions.ValidationError({"detail": "Invalid or expired verification code."})

    if user.is_email_verified:
        return {"message": "Email is already verified. You may log in."}

    result = verify_otp(PURPOSE_EMAIL_VERIFY, normalized_email, otp_code)
    if not result.verified:
        record_audit_event(
            action="EMAIL_VERIFIED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.FAILURE,
            actor=user,
            request=request,
            target_object_type="User",
            target_object_id=user.id,
            metadata={"reason": result.reason},
        )
        raise exceptions.ValidationError({"detail": "Invalid or expired verification code."})

    with transaction.atomic():
        user.is_email_verified = True
        user.save(update_fields=["is_email_verified", "updated_at"])
        OutboxEvent.objects.create(
            event_type="WELCOME_EMAIL",
            payload={"email": user.email, "full_name": user.get_display_name()},
        )
        record_audit_event(
            action="EMAIL_VERIFIED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.SUCCESS,
            actor=user,
            request=request,
            target_object_type="User",
            target_object_id=user.id,
        )

    return {"message": "Email verified successfully. You can now log in."}


def resend_verification_otp(*, email: str, request=None) -> dict:
    normalized_email = UserManager.normalize_email_address(email)
    enforce_rate_limit("otp_resend", normalized_email)
    enforce_rate_limit("otp_send", normalized_email)

    user = User.objects.select_related("profile").filter(email=normalized_email).first()
    if user and not user.is_email_verified:
        otp_result = issue_otp(PURPOSE_EMAIL_VERIFY, normalized_email)
        if not otp_result.issued:
            raise RateLimitExceeded(
                result=RateLimitResult(
                    allowed=False,
                    limit=settings.OTP_HOURLY_LIMIT,
                    remaining=0,
                    reset_at=int(timezone.now().timestamp()) + otp_result.retry_after,
                    retry_after=otp_result.retry_after,
                ),
                scope="otp_resend",
            )
        send_otp_email.apply_async(
            kwargs={
                "email": user.email,
                "otp_code": otp_result.otp_code,
                "purpose": PURPOSE_EMAIL_VERIFY,
                "full_name": user.get_display_name(),
            },
            kwargsrepr="{'email': '[REDACTED]', 'otp_code': '[REDACTED]', 'purpose': 'email_verify'}",
        )

    return {"message": "If your account requires verification, a new code has been sent."}


def _create_session_for_user(user: User, *, ip: str, request=None) -> tuple[UserSession, str, str]:
    now = timezone.now()
    user_agent = (request.META.get("HTTP_USER_AGENT") or "")[:512] if request else ""
    abs_days = getattr(settings, "ABSOLUTE_SESSION_LIFETIME_DAYS", 30)
    expires_at = now + timedelta(days=abs_days)

    session = UserSession(
        id=uuid.uuid4(),
        user=user,
        refresh_token_jti="pending",  # noqa: S106
        refresh_token_hash="pending",  # noqa: S106
        token_family_id=uuid.uuid4(),
        device_info=_extract_device_info(user_agent),
        user_agent=user_agent,
        ip_address=ip if getattr(settings, "AUDIT_STORE_IP_ADDRESS", True) else None,
        last_active_at=now,
        expires_at=expires_at,
    )
    access_token, refresh_token, jti = _build_session_tokens(user, session)
    session.refresh_token_jti = jti
    session.refresh_token_hash = _hash_token_identifier(jti)
    session.save()

    user.last_login = now
    user.save(update_fields=["last_login"])
    return session, access_token, refresh_token


def send_login_otp(*, email: str, request=None) -> dict:
    """Issue a 6-digit login OTP for an existing verified account."""
    ip = get_client_ip(request) if request else "127.0.0.1"
    enforce_rate_limit("login_ip", ip)

    normalized_email = UserManager.normalize_email_address(email)
    user = User.objects.select_related("profile").filter(email=normalized_email).first()
    if not user:
        raise exceptions.NotFound({"detail": "Email not found. Please register first."})

    if not user.is_active or user.account_status != User.AccountStatus.ACTIVE:
        record_audit_event(
            action="LOGIN_FAILED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.DENIED,
            actor=user,
            request=request,
            target_object_type="User",
            target_object_id=user.id,
            metadata={"reason": f"STATUS_{user.account_status}", "method": "email_otp"},
        )
        raise exceptions.AuthenticationFailed("This account is inactive or suspended.")

    if not user.is_email_verified:
        raise exceptions.AuthenticationFailed("Please verify your email address before logging in.")

    otp_result = _issue_otp_or_raise(PURPOSE_LOGIN, normalized_email, scope="otp_send")
    send_otp_email.apply_async(
        kwargs={
            "email": user.email,
            "otp_code": otp_result.otp_code,
            "purpose": PURPOSE_LOGIN,
            "full_name": user.get_display_name(),
        },
        kwargsrepr="{'email': '[REDACTED]', 'otp_code': '[REDACTED]', 'purpose': 'login'}",
    )
    return {
        "message": "Sign-in code sent. Please check your email.",
        "expires_in": settings.OTP_EXPIRY_SECONDS,
        "resend_cooldown": settings.OTP_RESEND_COOLDOWN_SECONDS,
    }


def verify_login_otp(*, email: str, otp_code: str, request=None) -> tuple[User, str, str]:
    """Verify login OTP atomically and issue HttpOnly JWT session tokens."""
    normalized_email = UserManager.normalize_email_address(email)
    ip = get_client_ip(request) if request else "127.0.0.1"
    enforce_rate_limit("login_ip", ip)
    enforce_rate_limit("login_account", normalized_email)

    user = (
        User.objects.select_related("profile", "student_profile", "address_info")
        .filter(email=normalized_email)
        .first()
    )
    if not user:
        raise exceptions.NotFound({"detail": "Email not found. Please register first."})

    if not user.is_active or user.account_status != User.AccountStatus.ACTIVE:
        raise exceptions.AuthenticationFailed("This account is inactive or suspended.")

    if not user.is_email_verified:
        raise exceptions.AuthenticationFailed("Please verify your email address before logging in.")

    result = verify_otp(PURPOSE_LOGIN, normalized_email, otp_code)
    if not result.verified:
        record_audit_event(
            action="LOGIN_FAILED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.FAILURE,
            actor=user,
            request=request,
            target_object_type="User",
            target_object_id=user.id,
            metadata={"reason": result.reason, "method": "email_otp"},
        )
        raise exceptions.AuthenticationFailed("Invalid or expired verification code.")

    with transaction.atomic():
        session, access_token, refresh_token = _create_session_for_user(
            user, ip=ip, request=request
        )
        record_audit_event(
            action="LOGIN_SUCCESS",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.SUCCESS,
            actor=user,
            request=request,
            session_id=session.id,
            target_object_type="UserSession",
            target_object_id=session.id,
            metadata={"method": "email_otp"},
        )

    return user, access_token, refresh_token


def login_user(*, email: str, password: str, request=None) -> tuple[User, str, str]:
    normalized_email = UserManager.normalize_email_address(email)
    ip = get_client_ip(request) if request else "127.0.0.1"
    enforce_rate_limit("login_ip", ip)
    enforce_rate_limit("login_account", normalized_email)

    user = User.objects.filter(email=normalized_email).first()
    if not user or not user.check_password(password):
        record_audit_event(
            action="LOGIN_FAILED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.FAILURE,
            actor=user,
            request=request,
            target_object_type="User",
            target_object_id=user.id if user else "",
            metadata={"reason": "INVALID_CREDENTIALS"},
        )
        raise exceptions.AuthenticationFailed("Invalid email or password.")

    if not user.is_email_verified:
        record_audit_event(
            action="LOGIN_FAILED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.DENIED,
            actor=user,
            request=request,
            target_object_type="User",
            target_object_id=user.id,
            metadata={"reason": "EMAIL_UNVERIFIED"},
        )
        raise exceptions.AuthenticationFailed("Please verify your email address before logging in.")

    if not user.is_active or user.account_status != User.AccountStatus.ACTIVE:
        record_audit_event(
            action="LOGIN_FAILED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.DENIED,
            actor=user,
            request=request,
            target_object_type="User",
            target_object_id=user.id,
            metadata={"reason": f"STATUS_{user.account_status}"},
        )
        raise exceptions.AuthenticationFailed("Invalid email or password.")

    with transaction.atomic():
        session, access_token, refresh_token = _create_session_for_user(
            user, ip=ip, request=request
        )

        record_audit_event(
            action="LOGIN_SUCCESS",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.SUCCESS,
            actor=user,
            request=request,
            session_id=session.id,
            target_object_type="UserSession",
            target_object_id=session.id,
        )

    return user, access_token, refresh_token


def refresh_session_tokens(*, raw_refresh_token: str, request=None) -> tuple[str, str]:
    """Rotate refresh token atomically and detect refresh-token reuse across the token family."""
    if not raw_refresh_token:
        raise exceptions.AuthenticationFailed("Refresh token missing.")

    try:
        token = RefreshToken(raw_refresh_token)
    except TokenError as exc:
        raise exceptions.AuthenticationFailed("Invalid or expired refresh token.") from exc

    jti = str(token.get("jti", ""))
    sid = str(token.get("sid", ""))
    if not jti or not sid:
        raise exceptions.AuthenticationFailed("Malformed refresh token.")

    enforce_rate_limit("token_refresh", sid)
    now = timezone.now()

    # Reuse check outside atomic rotation transaction so revocation commits even on error return
    reused = (
        RotatedRefreshToken.objects.select_related("session", "session__user")
        .filter(jti=jti)
        .first()
    )
    if reused:
        with transaction.atomic():
            UserSession.objects.filter(
                token_family_id=reused.token_family_id,
                revoked_at__isnull=True,
            ).update(revoked_at=now, revocation_reason="REFRESH_TOKEN_REUSE_DETECTED")
            record_audit_event(
                action="REFRESH_TOKEN_REUSE_DETECTED",
                event_category=AuditLog.EventCategory.SECURITY,
                outcome=AuditLog.Outcome.DENIED,
                actor=reused.session.user,
                request=request,
                session_id=reused.session_id,
                target_object_type="UserSession",
                target_object_id=reused.session_id,
                metadata={"token_family_id": str(reused.token_family_id)},
            )
        raise exceptions.AuthenticationFailed("Session compromised. Please log in again.")

    with transaction.atomic():
        session = (
            UserSession.objects.select_for_update().select_related("user").filter(id=sid).first()
        )
        if not session or not session.is_active:
            raise exceptions.AuthenticationFailed("Session expired or revoked.")

        # Re-check reuse after acquiring row lock in case of simultaneous request race
        if session.refresh_token_jti != jti:
            UserSession.objects.filter(
                token_family_id=session.token_family_id,
                revoked_at__isnull=True,
            ).update(revoked_at=now, revocation_reason="REFRESH_TOKEN_REUSE_DETECTED")
            # Commit revocation before returning error via explicit audit entry
            raise _ReuseDetectedError(session)

        user = session.user
        if not user.can_login:
            session.revoked_at = now
            session.revocation_reason = "USER_INACTIVE"
            session.save(update_fields=["revoked_at", "revocation_reason", "updated_at"])
            raise exceptions.AuthenticationFailed("User account is inactive.")

        RotatedRefreshToken.objects.create(
            jti=jti,
            session=session,
            token_family_id=session.token_family_id,
            expires_at=session.expires_at,
        )

        new_access, new_refresh, new_jti = _build_session_tokens(user, session)
        session.refresh_token_jti = new_jti
        session.refresh_token_hash = _hash_token_identifier(new_jti)
        session.last_active_at = now
        session.save(
            update_fields=[
                "refresh_token_jti",
                "refresh_token_hash",
                "last_active_at",
                "updated_at",
            ]
        )

        record_audit_event(
            action="TOKEN_REFRESHED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.SUCCESS,
            actor=user,
            request=request,
            session_id=session.id,
            target_object_type="UserSession",
            target_object_id=session.id,
        )

    return new_access, new_refresh


class _ReuseDetectedError(Exception):
    def __init__(self, session: UserSession):
        self.session = session
        super().__init__("Refresh token reuse detected")


def safe_refresh_session_tokens(*, raw_refresh_token: str, request=None) -> tuple[str, str]:
    try:
        return refresh_session_tokens(raw_refresh_token=raw_refresh_token, request=request)
    except _ReuseDetectedError as err:
        now = timezone.now()
        UserSession.objects.filter(
            token_family_id=err.session.token_family_id,
            revoked_at__isnull=True,
        ).update(revoked_at=now, revocation_reason="REFRESH_TOKEN_REUSE_DETECTED")
        record_audit_event(
            action="REFRESH_TOKEN_REUSE_DETECTED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.DENIED,
            actor=err.session.user,
            request=request,
            session_id=err.session.id,
            target_object_type="UserSession",
            target_object_id=err.session.id,
            metadata={"token_family_id": str(err.session.token_family_id)},
        )
        raise exceptions.AuthenticationFailed("Session compromised. Please log in again.") from err


@transaction.atomic
def logout_current_session(
    *, user: User, session_id=None, raw_refresh_token: str | None = None, request=None
) -> None:
    now = timezone.now()
    target_session = None
    if session_id:
        target_session = UserSession.objects.filter(
            id=session_id, user=user, revoked_at__isnull=True
        ).first()
    elif raw_refresh_token:
        try:
            tok = RefreshToken(raw_refresh_token)
            target_session = UserSession.objects.filter(
                id=tok.get("sid"), user=user, revoked_at__isnull=True
            ).first()
        except TokenError:
            target_session = None

    if target_session:
        target_session.revoked_at = now
        target_session.revocation_reason = "LOGOUT"
        target_session.save(update_fields=["revoked_at", "revocation_reason", "updated_at"])

    record_audit_event(
        action="LOGOUT",
        event_category=AuditLog.EventCategory.SECURITY,
        outcome=AuditLog.Outcome.SUCCESS,
        actor=user,
        request=request,
        session_id=target_session.id if target_session else session_id,
        target_object_type="UserSession",
        target_object_id=target_session.id if target_session else "",
    )


@transaction.atomic
def revoke_all_user_sessions(
    *, user: User, reason: str = "LOGOUT_ALL", actor=None, request=None
) -> int:
    now = timezone.now()
    count = UserSession.objects.filter(user=user, revoked_at__isnull=True).update(
        revoked_at=now,
        revocation_reason=reason,
    )
    record_audit_event(
        action="SESSION_REVOKED",
        event_category=AuditLog.EventCategory.SECURITY,
        outcome=AuditLog.Outcome.SUCCESS,
        actor=actor or user,
        request=request,
        target_object_type="User",
        target_object_id=user.id,
        metadata={"revoked_count": count, "reason": reason},
    )
    return count


@transaction.atomic
def revoke_single_session(*, user: User, session_id, request=None) -> None:
    session = UserSession.objects.filter(id=session_id).first()
    if not session:
        raise exceptions.NotFound("Session not found.")
    if str(session.user_id) != str(user.id) and not user.is_platform_admin:
        raise exceptions.PermissionDenied("You cannot revoke another user's session.")

    if session.revoked_at is None:
        session.revoked_at = timezone.now()
        session.revocation_reason = (
            "REVOKED_BY_USER" if str(session.user_id) == str(user.id) else "REVOKED_BY_ADMIN"
        )
        session.save(update_fields=["revoked_at", "revocation_reason", "updated_at"])

    record_audit_event(
        action="SESSION_REVOKED",
        event_category=AuditLog.EventCategory.SECURITY,
        outcome=AuditLog.Outcome.SUCCESS,
        actor=user,
        request=request,
        session_id=session.id,
        target_object_type="UserSession",
        target_object_id=session.id,
    )


def request_password_reset(*, email: str, request=None) -> dict:
    normalized_email = UserManager.normalize_email_address(email)
    enforce_rate_limit("password_reset", normalized_email)

    user = (
        User.objects.select_related("profile")
        .filter(email=normalized_email, is_active=True)
        .first()
    )
    if user and user.is_email_verified:
        otp_result = issue_otp(PURPOSE_PASSWORD_RESET, normalized_email)
        if otp_result.issued:
            send_otp_email.apply_async(
                kwargs={
                    "email": user.email,
                    "otp_code": otp_result.otp_code,
                    "purpose": PURPOSE_PASSWORD_RESET,
                    "full_name": user.get_display_name(),
                },
                kwargsrepr="{'email': '[REDACTED]', 'otp_code': '[REDACTED]', 'purpose': 'password_reset'}",
            )
            record_audit_event(
                action="PASSWORD_RESET_REQUESTED",
                event_category=AuditLog.EventCategory.SECURITY,
                outcome=AuditLog.Outcome.SUCCESS,
                actor=user,
                request=request,
                target_object_type="User",
                target_object_id=user.id,
            )

    return {"message": "If an account with that email exists, a password reset code has been sent."}


def reset_password(*, email: str, otp_code: str, new_password: str, request=None) -> dict:
    normalized_email = UserManager.normalize_email_address(email)
    user = User.objects.filter(email=normalized_email, is_active=True).first()
    if not user:
        raise exceptions.ValidationError({"detail": "Invalid or expired reset code."})

    result = verify_otp(PURPOSE_PASSWORD_RESET, normalized_email, otp_code)
    if not result.verified:
        record_audit_event(
            action="PASSWORD_RESET_COMPLETED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.FAILURE,
            actor=user,
            request=request,
            target_object_type="User",
            target_object_id=user.id,
            metadata={"reason": result.reason},
        )
        raise exceptions.ValidationError({"detail": "Invalid or expired reset code."})

    with transaction.atomic():
        user.set_password(new_password)
        user.save(update_fields=["password", "updated_at"])
        revoke_all_user_sessions(user=user, reason="PASSWORD_RESET", actor=user, request=request)
        record_audit_event(
            action="PASSWORD_RESET_COMPLETED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.SUCCESS,
            actor=user,
            request=request,
            target_object_type="User",
            target_object_id=user.id,
        )

    return {
        "message": "Password has been reset successfully. Please log in with your new password."
    }


@transaction.atomic
def change_password(*, user: User, old_password: str, new_password: str, request=None) -> dict:
    if not user.check_password(old_password):
        record_audit_event(
            action="PASSWORD_CHANGED",
            event_category=AuditLog.EventCategory.SECURITY,
            outcome=AuditLog.Outcome.FAILURE,
            actor=user,
            request=request,
            target_object_type="User",
            target_object_id=user.id,
        )
        raise exceptions.ValidationError({"old_password": "Current password is incorrect."})

    user.set_password(new_password)
    user.save(update_fields=["password", "updated_at"])
    revoke_all_user_sessions(user=user, reason="PASSWORD_CHANGED", actor=user, request=request)
    record_audit_event(
        action="PASSWORD_CHANGED",
        event_category=AuditLog.EventCategory.SECURITY,
        outcome=AuditLog.Outcome.SUCCESS,
        actor=user,
        request=request,
        target_object_type="User",
        target_object_id=user.id,
    )
    return {"message": "Password changed successfully. Please log in again."}
