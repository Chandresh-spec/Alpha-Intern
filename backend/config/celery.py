"""Celery application configuration for Alpha Intern."""

import os

from celery import Celery
from celery.schedules import crontab

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.development")

app = Celery("alpha_intern")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()

app.conf.beat_schedule = {
    "cleanup-expired-sessions-hourly": {
        "task": "apps.authentication.tasks.cleanup_expired_sessions",
        "schedule": crontab(minute=15),
    },
    "refresh-platform-statistics-every-5-min": {
        "task": "apps.dashboard.tasks.refresh_platform_statistics_cache",
        "schedule": crontab(minute="*/5"),
    },
    "cleanup-old-audit-logs-daily": {
        "task": "apps.audit.tasks.enforce_audit_log_retention",
        "schedule": crontab(hour=3, minute=0),
    },
    "process-transactional-outbox-every-minute": {
        "task": "apps.common.tasks.process_outbox_events",
        "schedule": crontab(minute="*"),
    },
}
