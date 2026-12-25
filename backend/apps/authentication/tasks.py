"""Celery background tasks for authentication emails and session cleanup."""

import logging

from celery import shared_task
from django.utils import timezone

from apps.authentication.email_provider import get_email_provider
from apps.authentication.models import RotatedRefreshToken, UserSession
from apps.authentication.otp import PURPOSE_LOGIN, PURPOSE_PASSWORD_RESET

logger = logging.getLogger(__name__)


@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_backoff_max=300,
    max_retries=4,
    soft_time_limit=30,
)
def send_otp_email(
    self, *, email: str, otp_code: str, purpose: str, full_name: str = "Student"
) -> None:
    """Send OTP verification or password reset email without ever logging the OTP value."""
    provider = get_email_provider()
    if purpose == PURPOSE_PASSWORD_RESET:
        subject = "Alpha Intern — Password Reset Code"
        body = (
            f"Hi {full_name},\n\n"
            f"Your Alpha Intern password reset verification code is: {otp_code}\n"
            "This code expires in 5 minutes. If you did not request a password reset, ignore this email.\n\n"
            "— Alpha Intern Security Team"
        )
    elif purpose == PURPOSE_LOGIN:
        subject = "Alpha Intern — Your Sign-In Code"
        body = (
            f"Hi {full_name},\n\n"
            f"Your Alpha Intern sign-in verification code is: {otp_code}\n"
            "This code expires in 5 minutes. If you did not attempt to sign in, ignore this email.\n\n"
            "— Alpha Intern Security Team"
        )
    else:
        subject = "Alpha Intern — Verify Your Email Address"
        body = (
            f"Hi {full_name},\n\n"
            f"Welcome to Alpha Intern! Your email verification code is: {otp_code}\n"
            "This code expires in 5 minutes.\n\n"
            "— Alpha Intern Team"
        )

    provider.send_email(to_email=email, subject=subject, body_text=body)
    logger.info("OTP email dispatched for purpose=%s", purpose)


@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    max_retries=3,
    soft_time_limit=30,
)
def send_welcome_email(self, *, email: str, full_name: str = "Student") -> None:
    provider = get_email_provider()
    subject = "Welcome to Alpha Intern!"
    body = (
        f"Hi {full_name},\n\n"
        "Welcome to your complete placement preparation journey on Alpha Intern.\n"
        "Your email is verified and all V1 learning tracks, sheets, and roadmaps are ready for you.\n\n"
        "— Alpha Intern Team"
    )
    provider.send_email(to_email=email, subject=subject, body_text=body)
    logger.info("Welcome email dispatched")


@shared_task
def cleanup_expired_sessions() -> dict[str, int]:
    """Purge expired rotated token records and mark stale expired sessions."""
    now = timezone.now()
    deleted_rotated, _ = RotatedRefreshToken.objects.filter(expires_at__lt=now).delete()
    revoked_expired = UserSession.objects.filter(
        revoked_at__isnull=True,
        expires_at__lt=now,
    ).update(revoked_at=now, revocation_reason="EXPIRED")
    return {"deleted_rotated_tokens": deleted_rotated, "expired_sessions": revoked_expired}
