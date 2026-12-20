"""Student resource progress, learning activity, and daily heatmap models."""

import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.common.models import TimeStampedUUIDModel
from apps.learning.models import Resource, Topic


class ResourceProgress(TimeStampedUUIDModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="resource_progress",
    )
    resource = models.ForeignKey(
        Resource,
        on_delete=models.CASCADE,
        related_name="student_progress",
    )
    is_completed = models.BooleanField(default=False)
    first_completed_at = models.DateTimeField(null=True, blank=True)
    last_completed_at = models.DateTimeField(null=True, blank=True)
    last_accessed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "resource"], name="uniq_user_resource_progress"
            ),
        ]
        indexes = [
            models.Index(fields=["user", "is_completed"]),
            models.Index(fields=["user", "last_accessed_at"]),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} -> {self.resource_id} ({self.is_completed})"


class LearningActivity(TimeStampedUUIDModel):
    class ActivityType(models.TextChoices):
        RESOURCE_COMPLETED = "RESOURCE_COMPLETED", "Resource Completed"
        ROADMAP_STEP_COMPLETED = "ROADMAP_STEP_COMPLETED", "Roadmap Step Completed"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="learning_activities",
    )
    activity_type = models.CharField(
        max_length=40,
        choices=ActivityType.choices,
        default=ActivityType.RESOURCE_COMPLETED,
    )
    resource = models.ForeignKey(
        Resource,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="activity_events",
    )
    topic = models.ForeignKey(
        Topic,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="activity_events",
    )
    event_timestamp = models.DateTimeField(default=timezone.now)
    activity_date = models.DateField(db_index=True)

    class Meta:
        ordering = ["-event_timestamp"]
        indexes = [
            models.Index(fields=["user", "created_at"]),
            models.Index(fields=["user", "activity_date"]),
        ]


class DailyActivity(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="daily_activities",
    )
    activity_date = models.DateField()
    completed_resource_count = models.PositiveIntegerField(default=0)
    activity_count = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["activity_date"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "activity_date"], name="uniq_user_daily_activity"
            ),
        ]
        indexes = [
            models.Index(fields=["user", "activity_date"]),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} {self.activity_date}: {self.activity_count}"


class ResourceBookmark(TimeStampedUUIDModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookmarks",
    )
    resource = models.ForeignKey(
        Resource,
        on_delete=models.CASCADE,
        related_name="bookmarked_by",
    )

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "resource"], name="uniq_user_resource_bookmark"
            ),
        ]


class DailyPlanTask(TimeStampedUUIDModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="daily_plan_tasks",
    )
    title = models.CharField(max_length=180)
    is_completed = models.BooleanField(default=False)
    task_date = models.DateField(db_index=True)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["display_order", "created_at"]
        indexes = [
            models.Index(fields=["user", "task_date"]),
        ]
