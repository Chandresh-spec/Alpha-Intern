"""Persistent session and refresh-token family tracking models."""

import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.common.models import TimeStampedUUIDModel


class UserSession(TimeStampedUUIDModel):
    """Tracks an active or revoked login session and its current refresh token."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="sessions",
    )
    refresh_token_jti = models.CharField(max_length=64, unique=True)
    refresh_token_hash = models.CharField(max_length=64)
    token_family_id = models.UUIDField(default=uuid.uuid4, db_index=True)
    device_info = models.CharField(max_length=255, blank=True)
    user_agent = models.CharField(max_length=512, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    last_active_at = models.DateTimeField(default=timezone.now)
    expires_at = models.DateTimeField()
    revoked_at = models.DateTimeField(null=True, blank=True)
    revocation_reason = models.CharField(max_length=100, blank=True)

    class Meta:
        ordering = ["-last_active_at"]
        indexes = [
            models.Index(fields=["user", "revoked_at", "expires_at"]),
            models.Index(fields=["token_family_id", "revoked_at"]),
        ]

    @property
    def is_active(self) -> bool:
        return self.revoked_at is None and self.expires_at > timezone.now()

    def __str__(self) -> str:
        status = "active" if self.is_active else "revoked"
        return f"Session {self.id} ({self.user_id}, {status})"


class RotatedRefreshToken(TimeStampedUUIDModel):
    """Records previously rotated JTIs for strict refresh-token reuse detection."""

    jti = models.CharField(max_length=64, unique=True)
    session = models.ForeignKey(
        UserSession,
        on_delete=models.CASCADE,
        related_name="rotated_tokens",
    )
    token_family_id = models.UUIDField(db_index=True)
    expires_at = models.DateTimeField()

    class Meta:
        indexes = [
            models.Index(fields=["expires_at"]),
        ]

    def __str__(self) -> str:
        return f"RotatedJTI {self.jti}"
