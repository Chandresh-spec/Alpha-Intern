"""Audit log retention maintenance Celery task."""

import logging
from datetime import timedelta

from celery import shared_task
from django.conf import settings
from django.utils import timezone

from apps.audit.models import AuditLog

logger = logging.getLogger(__name__)


@shared_task
def enforce_audit_log_retention():
    """Purge expired audit records beyond configured retention window via raw queryset delete."""
    retention_days = getattr(settings, "AUDIT_LOG_RETENTION_DAYS", 365)
    cutoff = timezone.now() - timedelta(days=retention_days)
    deleted_count, _ = AuditLog._base_manager.filter(created_at__lt=cutoff).delete()
    logger.info(
        "Audit retention task deleted %s records older than %s days", deleted_count, retention_days
    )
    return {"deleted": deleted_count}
