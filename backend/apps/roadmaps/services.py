"""Services for roadmap management and manual step completion."""

from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.audit.models import AuditLog
from apps.audit.services import record_audit_event
from apps.common.cache import invalidate_learning_catalog_caches, invalidate_user_progress_caches
from apps.progress.models import LearningActivity
from apps.progress.services import _increment_daily_activity, get_user_local_date
from apps.roadmaps.models import Roadmap, RoadmapStep, RoadmapStepProgress


@transaction.atomic
def set_manual_roadmap_step_completion(
    *, user, step: RoadmapStep, is_completed: bool
) -> RoadmapStepProgress:
    if step.has_linked_target:
        raise ValidationError(
            {
                "detail": "Steps linked to learning content derive completion automatically from resource progress."
            }
        )

    now = timezone.now()
    row = RoadmapStepProgress.objects.select_for_update().filter(user=user, step=step).first()
    if not row:
        try:
            with transaction.atomic():
                row = RoadmapStepProgress.objects.create(user=user, step=step)
                row = RoadmapStepProgress.objects.select_for_update().get(id=row.id)
        except IntegrityError:
            row = RoadmapStepProgress.objects.select_for_update().get(user=user, step=step)

    first_completion = row.completed_at is None
    row.is_completed = is_completed
    if is_completed and first_completion:
        row.completed_at = now
        local_date = get_user_local_date(user, now)
        LearningActivity.objects.create(
            user=user,
            activity_type=LearningActivity.ActivityType.ROADMAP_STEP_COMPLETED,
            event_timestamp=now,
            activity_date=local_date,
        )
        _increment_daily_activity(user, local_date, is_resource=False)

    row.save(update_fields=["is_completed", "completed_at", "updated_at"])
    invalidate_user_progress_caches(str(user.id))
    return row


@transaction.atomic
def create_roadmap(*, data: dict, actor, request=None) -> Roadmap:
    roadmap = Roadmap.objects.create(**data)
    record_audit_event(
        action="ROADMAP_CREATED",
        event_category=AuditLog.EventCategory.ADMIN,
        actor=actor,
        request=request,
        target_object_type="Roadmap",
        target_object_id=roadmap.id,
        updated_values={"title": roadmap.title, "status": roadmap.status},
    )
    invalidate_learning_catalog_caches()
    return roadmap


@transaction.atomic
def update_roadmap(*, roadmap: Roadmap, data: dict, actor, request=None) -> Roadmap:
    prev = {"title": roadmap.title, "status": roadmap.status}
    for k, v in data.items():
        setattr(roadmap, k, v)
    roadmap.save()
    record_audit_event(
        action="ROADMAP_UPDATED",
        event_category=AuditLog.EventCategory.ADMIN,
        actor=actor,
        request=request,
        target_object_type="Roadmap",
        target_object_id=roadmap.id,
        previous_values=prev,
        updated_values={"title": roadmap.title, "status": roadmap.status},
    )
    invalidate_learning_catalog_caches()
    return roadmap


@transaction.atomic
def set_roadmap_status(*, roadmap: Roadmap, new_status: str, actor, request=None) -> Roadmap:
    return update_roadmap(
        roadmap=roadmap, data={"status": new_status}, actor=actor, request=request
    )
