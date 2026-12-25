"""Concurrency-safe progress tracking and heatmap recording services."""

from datetime import date
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from django.conf import settings
from django.core.exceptions import ObjectDoesNotExist
from django.db import IntegrityError, transaction
from django.db.models import F
from django.utils import timezone

from apps.common.cache import invalidate_user_progress_caches
from apps.common.rate_limiter import enforce_rate_limit
from apps.learning.models import Resource
from apps.progress.models import DailyActivity, LearningActivity, ResourceProgress


def get_user_local_date(user, dt=None) -> date:
    """Convert UTC timestamp to the student's configured local calendar date (default Asia/Kolkata)."""
    dt = dt or timezone.now()
    tz_name = None
    try:
        tz_name = user.profile.timezone
    except ObjectDoesNotExist:
        tz_name = None
    tz_name = tz_name or getattr(settings, "DEFAULT_USER_TIMEZONE", "Asia/Kolkata")
    try:
        tz = ZoneInfo(tz_name)
    except ZoneInfoNotFoundError:
        tz = ZoneInfo("Asia/Kolkata")
    return dt.astimezone(tz).date()


def _lock_or_create_resource_progress(user, resource: Resource) -> ResourceProgress:
    """Acquire row lock on (user, resource) progress row safely under concurrent requests."""
    existing = (
        ResourceProgress.objects.select_for_update().filter(user=user, resource=resource).first()
    )
    if existing:
        return existing

    try:
        with transaction.atomic():
            created = ResourceProgress.objects.create(user=user, resource=resource)
            return ResourceProgress.objects.select_for_update().get(id=created.id)
    except IntegrityError:
        return ResourceProgress.objects.select_for_update().get(user=user, resource=resource)


def _increment_daily_activity(user, activity_date: date, *, is_resource: bool = True) -> None:
    """Atomically increment DailyActivity aggregate counters."""
    row = (
        DailyActivity.objects.select_for_update()
        .filter(user=user, activity_date=activity_date)
        .first()
    )
    if not row:
        try:
            with transaction.atomic():
                DailyActivity.objects.create(
                    user=user,
                    activity_date=activity_date,
                    completed_resource_count=1 if is_resource else 0,
                    activity_count=1,
                )
                return
        except IntegrityError:
            row = DailyActivity.objects.select_for_update().get(
                user=user, activity_date=activity_date
            )

    updates = {"activity_count": F("activity_count") + 1}
    if is_resource:
        updates["completed_resource_count"] = F("completed_resource_count") + 1
    DailyActivity.objects.filter(id=row.id).update(**updates)


@transaction.atomic
def set_resource_completion(*, user, resource: Resource, is_completed: bool) -> ResourceProgress:
    """Idempotently mark a resource completed or incomplete with anti-inflation heatmap tracking."""
    enforce_rate_limit("progress_update", str(user.id))
    now = timezone.now()
    progress = _lock_or_create_resource_progress(user, resource)
    progress.last_accessed_at = now

    if is_completed:
        is_first_completion = progress.first_completed_at is None
        if not progress.is_completed:
            progress.is_completed = True
            progress.last_completed_at = now
            if is_first_completion:
                progress.first_completed_at = now
                local_date = get_user_local_date(user, now)
                LearningActivity.objects.create(
                    user=user,
                    activity_type=LearningActivity.ActivityType.RESOURCE_COMPLETED,
                    resource=resource,
                    topic=resource.learning_sheet.topic,
                    event_timestamp=now,
                    activity_date=local_date,
                )
                _increment_daily_activity(user, local_date, is_resource=True)
        progress.save(
            update_fields=[
                "is_completed",
                "first_completed_at",
                "last_completed_at",
                "last_accessed_at",
                "updated_at",
            ]
        )
    else:
        if progress.is_completed:
            progress.is_completed = False
        progress.save(update_fields=["is_completed", "last_accessed_at", "updated_at"])

    invalidate_user_progress_caches(str(user.id))
    return progress


@transaction.atomic
def record_resource_access(*, user, resource: Resource) -> ResourceProgress:
    """Track resource access for Continue Learning without marking it completed."""
    now = timezone.now()
    progress = _lock_or_create_resource_progress(user, resource)
    progress.last_accessed_at = now
    progress.save(update_fields=["last_accessed_at", "updated_at"])
    invalidate_user_progress_caches(str(user.id))
    return progress
