"""Selectors and progress computation for dynamic roadmaps."""

from apps.common.cache import cache_get_or_set
from apps.learning.models import PublicationStatus, Resource
from apps.progress.models import ResourceProgress
from apps.progress.selectors import get_user_subject_completion, get_user_topic_progress_map
from apps.roadmaps.models import Roadmap, RoadmapStepProgress


def get_published_roadmaps_data() -> list[dict]:
    def _load() -> list[dict]:
        roadmaps = (
            Roadmap.objects.filter(status=PublicationStatus.PUBLISHED)
            .prefetch_related("steps")
            .order_by("display_order", "title")
        )
        return [
            {
                "id": str(r.id),
                "title": r.title,
                "slug": r.slug,
                "description": r.description,
                "thumbnail_url": r.thumbnail_url,
                "estimated_duration": r.estimated_duration,
                "display_order": r.display_order,
                "steps_count": r.steps.count(),
            }
            for r in roadmaps
        ]

    return cache_get_or_set("roadmaps", _load, ttl_seconds=900, namespace="roadmaps")


def get_roadmap_with_user_progress(*, roadmap: Roadmap, user=None) -> dict:
    steps = list(
        roadmap.steps.select_related(
            "linked_subject",
            "linked_topic",
            "linked_topic__subject",
            "linked_learning_sheet",
            "linked_learning_sheet__topic",
            "linked_learning_sheet__topic__subject",
        ).order_by("display_order", "title")
    )

    manual_map: dict[str, bool] = {}
    topic_progress_map: dict[str, float] = {}
    if user and getattr(user, "is_authenticated", False) and user.can_login:
        manual_rows = RoadmapStepProgress.objects.filter(user=user, step__roadmap=roadmap)
        manual_map = {str(r.step_id): r.is_completed for r in manual_rows}
        if any(s.linked_topic_id for s in steps):
            topic_progress_map = get_user_topic_progress_map(user=user)

    enriched_steps = []
    completed_steps = 0

    for step in steps:
        completion_pct = 0.0
        is_completed = False
        target_type = None
        target_url = None
        target_label = None

        if step.linked_subject and step.linked_subject.status == PublicationStatus.PUBLISHED:
            target_type = "SUBJECT"
            target_url = f"/subjects/{step.linked_subject.slug}"
            target_label = step.linked_subject.title
            if user and getattr(user, "is_authenticated", False) and user.can_login:
                subj_prog = get_user_subject_completion(
                    user=user, subject_id=step.linked_subject_id
                )
                completion_pct = subj_prog["completion_percentage"]
                is_completed = subj_prog["total_required"] > 0 and completion_pct >= 100.0
        elif step.linked_topic and step.linked_topic.status == PublicationStatus.PUBLISHED:
            target_type = "TOPIC"
            target_url = f"/subjects/{step.linked_topic.subject.slug}"
            target_label = step.linked_topic.title
            if user and getattr(user, "is_authenticated", False) and user.can_login:
                completion_pct = topic_progress_map.get(str(step.linked_topic_id), 0.0)
                is_completed = completion_pct >= 100.0
        elif (
            step.linked_learning_sheet
            and step.linked_learning_sheet.status == PublicationStatus.PUBLISHED
        ):
            target_type = "LEARNING_SHEET"
            target_url = f"/learning/{step.linked_learning_sheet_id}"
            target_label = step.linked_learning_sheet.title
            if user and getattr(user, "is_authenticated", False) and user.can_login:
                req_ids = list(
                    Resource.objects.filter(
                        learning_sheet=step.linked_learning_sheet,
                        status=PublicationStatus.PUBLISHED,
                        is_required=True,
                    ).values_list("id", flat=True)
                )
                if req_ids:
                    comp_cnt = ResourceProgress.objects.filter(
                        user=user,
                        resource_id__in=req_ids,
                        is_completed=True,
                    ).count()
                    completion_pct = round((comp_cnt / len(req_ids)) * 100, 2)
                    is_completed = comp_cnt == len(req_ids)
        else:
            target_type = "MANUAL"
            is_completed = manual_map.get(str(step.id), False)
            completion_pct = 100.0 if is_completed else 0.0

        if is_completed:
            completed_steps += 1

        enriched_steps.append(
            {
                "id": str(step.id),
                "title": step.title,
                "description": step.description,
                "display_order": step.display_order,
                "target_type": target_type,
                "target_url": target_url,
                "target_label": target_label,
                "has_linked_target": step.has_linked_target,
                "completion_percentage": completion_pct,
                "is_completed": is_completed,
            }
        )

    total_steps = len(enriched_steps)
    overall_pct = round((completed_steps / total_steps) * 100, 2) if total_steps > 0 else 0.0

    return {
        "id": str(roadmap.id),
        "title": roadmap.title,
        "slug": roadmap.slug,
        "description": roadmap.description,
        "thumbnail_url": roadmap.thumbnail_url,
        "estimated_duration": roadmap.estimated_duration,
        "total_steps": total_steps,
        "completed_steps": completed_steps,
        "completion_percentage": overall_pct,
        "steps": enriched_steps,
    }
