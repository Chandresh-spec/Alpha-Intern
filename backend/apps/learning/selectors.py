"""Selectors for learning content with strict publication hierarchy filtering and Redis caching."""

from django.db.models import Prefetch, Q

from apps.common.cache import cache_get_or_set
from apps.learning.models import LearningSheet, PublicationStatus, Resource, Subject, Topic


def get_published_subjects_data() -> list[dict]:
    def _load() -> list[dict]:
        subjects = Subject.objects.filter(status=PublicationStatus.PUBLISHED).order_by(
            "display_order", "title"
        )
        return [
            {
                "id": str(s.id),
                "title": s.title,
                "slug": s.slug,
                "description": s.description,
                "icon": s.icon,
                "thumbnail_url": s.thumbnail_url,
                "display_order": s.display_order,
                "published_at": s.published_at.isoformat() if s.published_at else None,
            }
            for s in subjects
        ]

    return cache_get_or_set("subjects", _load, ttl_seconds=900, namespace="subjects")


def get_published_subject_by_slug(slug: str) -> Subject | None:
    return Subject.objects.filter(slug=slug, status=PublicationStatus.PUBLISHED).first()


def get_published_topics_qs(subject_id):
    return (
        Topic.objects.filter(
            subject_id=subject_id,
            subject__status=PublicationStatus.PUBLISHED,
            status=PublicationStatus.PUBLISHED,
        )
        .filter(Q(parent__isnull=True) | Q(parent__status=PublicationStatus.PUBLISHED))
        .select_related("subject", "parent")
        .prefetch_related(
            Prefetch(
                "learning_sheets",
                queryset=LearningSheet.objects.filter(status=PublicationStatus.PUBLISHED).order_by(
                    "display_order", "title"
                ),
            )
        )
        .order_by("display_order", "title")
    )


def get_published_topic_by_id(topic_id) -> Topic | None:
    return (
        Topic.objects.filter(
            id=topic_id,
            status=PublicationStatus.PUBLISHED,
            subject__status=PublicationStatus.PUBLISHED,
        )
        .filter(Q(parent__isnull=True) | Q(parent__status=PublicationStatus.PUBLISHED))
        .select_related("subject", "parent")
        .first()
    )


def get_published_sheet_by_id(sheet_id) -> LearningSheet | None:
    return (
        LearningSheet.objects.filter(
            id=sheet_id,
            status=PublicationStatus.PUBLISHED,
            topic__status=PublicationStatus.PUBLISHED,
            topic__subject__status=PublicationStatus.PUBLISHED,
        )
        .filter(
            Q(topic__parent__isnull=True) | Q(topic__parent__status=PublicationStatus.PUBLISHED)
        )
        .select_related("topic", "topic__parent", "topic__subject")
        .prefetch_related(
            Prefetch(
                "resources",
                queryset=Resource.objects.filter(status=PublicationStatus.PUBLISHED).order_by(
                    "display_order", "title"
                ),
            )
        )
        .first()
    )


def get_published_resource_by_id(resource_id) -> Resource | None:
    return (
        Resource.objects.filter(
            id=resource_id,
            status=PublicationStatus.PUBLISHED,
            learning_sheet__status=PublicationStatus.PUBLISHED,
            learning_sheet__topic__status=PublicationStatus.PUBLISHED,
            learning_sheet__topic__subject__status=PublicationStatus.PUBLISHED,
        )
        .filter(
            Q(learning_sheet__topic__parent__isnull=True)
            | Q(learning_sheet__topic__parent__status=PublicationStatus.PUBLISHED)
        )
        .select_related(
            "learning_sheet",
            "learning_sheet__topic",
            "learning_sheet__topic__parent",
            "learning_sheet__topic__subject",
        )
        .first()
    )
