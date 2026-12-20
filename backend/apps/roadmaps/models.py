"""Dynamic roadmap models with single-target validation and step progress."""

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q

from apps.common.models import TimeStampedUUIDModel
from apps.common.validators import validate_safe_external_url
from apps.learning.models import LearningSheet, PublicationStatus, Subject, Topic


class Roadmap(TimeStampedUUIDModel):
    title = models.CharField(max_length=180)
    slug = models.SlugField(max_length=180, unique=True)
    description = models.TextField(blank=True)
    thumbnail_url = models.URLField(
        max_length=500,
        blank=True,
        validators=[validate_safe_external_url],
    )
    estimated_duration = models.CharField(max_length=80, blank=True)
    status = models.CharField(
        max_length=20,
        choices=PublicationStatus.choices,
        default=PublicationStatus.DRAFT,
        db_index=True,
    )
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["display_order", "title"]
        indexes = [
            models.Index(fields=["status", "display_order"]),
        ]

    def __str__(self) -> str:
        return self.title


class RoadmapStep(TimeStampedUUIDModel):
    roadmap = models.ForeignKey(
        Roadmap,
        on_delete=models.CASCADE,
        related_name="steps",
    )
    title = models.CharField(max_length=180)
    description = models.TextField(blank=True)
    display_order = models.PositiveIntegerField(default=0)
    linked_subject = models.ForeignKey(
        Subject,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="roadmap_steps",
    )
    linked_topic = models.ForeignKey(
        Topic,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="roadmap_steps",
    )
    linked_learning_sheet = models.ForeignKey(
        LearningSheet,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="roadmap_steps",
    )

    class Meta:
        ordering = ["display_order", "title"]
        indexes = [
            models.Index(fields=["roadmap", "display_order"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(
                        linked_subject__isnull=True,
                        linked_topic__isnull=True,
                        linked_learning_sheet__isnull=True,
                    )
                    | Q(
                        linked_subject__isnull=False,
                        linked_topic__isnull=True,
                        linked_learning_sheet__isnull=True,
                    )
                    | Q(
                        linked_subject__isnull=True,
                        linked_topic__isnull=False,
                        linked_learning_sheet__isnull=True,
                    )
                    | Q(
                        linked_subject__isnull=True,
                        linked_topic__isnull=True,
                        linked_learning_sheet__isnull=False,
                    )
                ),
                name="chk_roadmap_step_at_most_one_target",
            ),
        ]

    @property
    def has_linked_target(self) -> bool:
        return bool(self.linked_subject_id or self.linked_topic_id or self.linked_learning_sheet_id)

    def clean(self) -> None:
        super().clean()
        linked_count = sum(
            1
            for field in (
                self.linked_subject_id,
                self.linked_topic_id,
                self.linked_learning_sheet_id,
            )
            if field is not None
        )
        if linked_count > 1:
            raise ValidationError("A roadmap step may link to at most one learning target.")

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.roadmap.title} — {self.title}"


class RoadmapStepProgress(TimeStampedUUIDModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="roadmap_step_progress",
    )
    step = models.ForeignKey(
        RoadmapStep,
        on_delete=models.CASCADE,
        related_name="student_progress",
    )
    is_completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "step"], name="uniq_user_roadmap_step_progress"
            ),
        ]
