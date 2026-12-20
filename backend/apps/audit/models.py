"""Append-only audit logging models."""

import uuid

from django.conf import settings
from django.core.exceptions import PermissionDenied
from django.db import models


class AuditLog(models.Model):
    """Immutable audit trail for security, administrative, and payment events."""

    class EventCategory(models.TextChoices):
        SECURITY = "SECURITY", "Security"
        ADMIN = "ADMIN", "Administrative"
        LEARNING = "LEARNING", "Learning"
        PAYMENT = "PAYMENT", "Payment"

    class Outcome(models.TextChoices):
        SUCCESS = "SUCCESS", "Success"
        FAILURE = "FAILURE", "Failure"
        DENIED = "DENIED", "Denied"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="audit_logs",
    )
    action = models.CharField(max_length=80, db_index=True)
    event_category = models.CharField(
        max_length=20,
        choices=EventCategory.choices,
        default=EventCategory.SECURITY,
        db_index=True,
    )
    target_object_type = models.CharField(max_length=80, blank=True, db_index=True)
    target_object_id = models.CharField(max_length=80, blank=True, db_index=True)
    outcome = models.CharField(
        max_length=20,
        choices=Outcome.choices,
        default=Outcome.SUCCESS,
        db_index=True,
    )
    request_id = models.CharField(max_length=64, blank=True, db_index=True)
    session_id = models.UUIDField(null=True, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=512, blank=True)
    previous_values = models.JSONField(null=True, blank=True)
    updated_values = models.JSONField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["actor", "created_at"]),
            models.Index(fields=["action", "created_at"]),
            models.Index(fields=["event_category", "created_at"]),
            models.Index(fields=["outcome", "created_at"]),
        ]

    def save(self, *args, **kwargs):
        if not self._state.adding:
            raise PermissionDenied("Audit logs are append-only and cannot be modified.")
        return super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise PermissionDenied("Audit logs cannot be deleted via ordinary application interfaces.")

    def __str__(self) -> str:
        return f"[{self.created_at}] {self.action} ({self.outcome})"
