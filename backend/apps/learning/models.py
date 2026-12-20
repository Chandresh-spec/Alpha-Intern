"""Database-driven learning content hierarchy models."""

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models

from apps.common.models import TimeStampedUUIDModel
from apps.common.validators import validate_safe_external_url


class PublicationStatus(models.TextChoices):
    DRAFT = "DRAFT", "Draft"
    PUBLISHED = "PUBLISHED", "Published"
    ARCHIVED = "ARCHIVED", "Archived"


class Subject(TimeStampedUUIDModel):
    title = models.CharField(max_length=150)
    slug = models.SlugField(max_length=160, unique=True)
    description = models.TextField(blank=True)
    icon = models.CharField(max_length=64, blank=True, default="book-open")
    thumbnail_url = models.URLField(
        max_length=500,
        blank=True,
        validators=[validate_safe_external_url],
    )
    display_order = models.PositiveIntegerField(default=0)
    status = models.CharField(
        max_length=20,
        choices=PublicationStatus.choices,
        default=PublicationStatus.DRAFT,
        db_index=True,
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="created_subjects",
    )
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="updated_subjects",
    )
    published_at = models.DateTimeField(null=True, blank=True)
    archived_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["display_order", "title"]
        indexes = [
            models.Index(fields=["status", "display_order"]),
        ]
        permissions = [
            ("can_publish_content", "Can publish and unpublish learning content"),
        ]

    def __str__(self) -> str:
        return self.title


class Topic(TimeStampedUUIDModel):
    subject = models.ForeignKey(
        Subject,
        on_delete=models.PROTECT,
        related_name="topics",
    )
    parent = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="subtopics",
    )
    title = models.CharField(max_length=180)
    slug = models.SlugField(max_length=180)
    description = models.TextField(blank=True)
    display_order = models.PositiveIntegerField(default=0)
    status = models.CharField(
        max_length=20,
        choices=PublicationStatus.choices,
        default=PublicationStatus.DRAFT,
        db_index=True,
    )

    class Meta:
        ordering = ["display_order", "title"]
        constraints = [
            models.UniqueConstraint(fields=["subject", "slug"], name="uniq_topic_subject_slug"),
        ]
        indexes = [
            models.Index(fields=["subject", "status", "display_order"]),
        ]

    def clean(self) -> None:
        super().clean()
        if self.parent_id:
            if self.parent_id == self.id:
                raise ValidationError({"parent": "A topic cannot be its own parent."})
            if self.parent.subject_id != self.subject_id:
                raise ValidationError({"parent": "Parent topic must belong to the same subject."})

            # Walk ancestors to prevent circular topic hierarchy
            visited = {self.id} if self.id else set()
            ancestor = self.parent
            while ancestor is not None:
                if ancestor.id in visited:
                    raise ValidationError({"parent": "Circular topic relationship detected."})
                visited.add(ancestor.id)
                ancestor = ancestor.parent

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.subject.title} / {self.title}"


class LearningSheet(TimeStampedUUIDModel):
    topic = models.ForeignKey(
        Topic,
        on_delete=models.PROTECT,
        related_name="learning_sheets",
    )
    title = models.CharField(max_length=180)
    description = models.TextField(blank=True)
    display_order = models.PositiveIntegerField(default=0)
    status = models.CharField(
        max_length=20,
        choices=PublicationStatus.choices,
        default=PublicationStatus.DRAFT,
        db_index=True,
    )

    class Meta:
        ordering = ["display_order", "title"]
        indexes = [
            models.Index(fields=["topic", "status", "display_order"]),
        ]

    def __str__(self) -> str:
        return f"{self.topic.title} — {self.title}"


class Resource(TimeStampedUUIDModel):
    class ResourceType(models.TextChoices):
        PROBLEM = "PROBLEM", "Problem"
        VIDEO = "VIDEO", "Video"
        DOCUMENTATION = "DOCUMENTATION", "Documentation"
        PDF = "PDF", "PDF"
        NOTES = "NOTES", "Notes"
        OTHER = "OTHER", "Other"

    class Difficulty(models.TextChoices):
        EASY = "EASY", "Easy"
        MEDIUM = "MEDIUM", "Medium"
        HARD = "HARD", "Hard"
        NA = "NA", "Not Applicable"

    class OwnershipClassification(models.TextChoices):
        EXTERNAL_PUBLIC = "EXTERNAL_PUBLIC", "External Public Link"
        CURATED_REFERENCE = "CURATED_REFERENCE", "Curated Reference"
        INTERNAL_ORIGINAL = "INTERNAL_ORIGINAL", "Internal Original"

    learning_sheet = models.ForeignKey(
        LearningSheet,
        on_delete=models.PROTECT,
        related_name="resources",
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    resource_type = models.CharField(
        max_length=20,
        choices=ResourceType.choices,
        default=ResourceType.PROBLEM,
        db_index=True,
    )
    external_url = models.URLField(
        max_length=1000,
        validators=[validate_safe_external_url],
    )
    difficulty = models.CharField(
        max_length=10,
        choices=Difficulty.choices,
        default=Difficulty.NA,
    )
    estimated_duration_minutes = models.PositiveSmallIntegerField(null=True, blank=True)
    display_order = models.PositiveIntegerField(default=0)
    status = models.CharField(
        max_length=20,
        choices=PublicationStatus.choices,
        default=PublicationStatus.DRAFT,
        db_index=True,
    )
    is_required = models.BooleanField(default=True)
    ownership_classification = models.CharField(
        max_length=30,
        choices=OwnershipClassification.choices,
        default=OwnershipClassification.EXTERNAL_PUBLIC,
    )

    class Meta:
        ordering = ["display_order", "title"]
        indexes = [
            models.Index(fields=["learning_sheet", "status", "display_order"]),
        ]

    def __str__(self) -> str:
        return self.title
