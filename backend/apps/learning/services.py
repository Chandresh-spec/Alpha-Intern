"""Learning content management services with atomic persistence, audit logging, and cache invalidation."""

from django.db import transaction
from django.utils import timezone

from apps.audit.models import AuditLog
from apps.audit.services import record_audit_event
from apps.common.cache import invalidate_learning_catalog_caches
from apps.learning.models import LearningSheet, PublicationStatus, Resource, Subject, Topic


@transaction.atomic
def create_subject(*, data: dict, actor, request=None) -> Subject:
    subject = Subject.objects.create(
        **data,
        created_by=actor,
        updated_by=actor,
        published_at=timezone.now() if data.get("status") == PublicationStatus.PUBLISHED else None,
    )
    record_audit_event(
        action="SUBJECT_CREATED",
        event_category=AuditLog.EventCategory.ADMIN,
        actor=actor,
        request=request,
        target_object_type="Subject",
        target_object_id=subject.id,
        updated_values={"title": subject.title, "slug": subject.slug, "status": subject.status},
    )
    invalidate_learning_catalog_caches(subject_id=str(subject.id))
    return subject


@transaction.atomic
def update_subject(*, subject: Subject, data: dict, actor, request=None) -> Subject:
    prev = {
        "title": subject.title,
        "status": subject.status,
        "display_order": subject.display_order,
    }
    for k, v in data.items():
        setattr(subject, k, v)
    subject.updated_by = actor
    if subject.status == PublicationStatus.PUBLISHED and not subject.published_at:
        subject.published_at = timezone.now()
    subject.save()
    record_audit_event(
        action="SUBJECT_UPDATED",
        event_category=AuditLog.EventCategory.ADMIN,
        actor=actor,
        request=request,
        target_object_type="Subject",
        target_object_id=subject.id,
        previous_values=prev,
        updated_values={
            "title": subject.title,
            "status": subject.status,
            "display_order": subject.display_order,
        },
    )
    invalidate_learning_catalog_caches(subject_id=str(subject.id))
    return subject


@transaction.atomic
def change_subject_publication(
    *, subject: Subject, new_status: str, actor, request=None
) -> Subject:
    prev_status = subject.status
    now = timezone.now()
    subject.status = new_status
    subject.updated_by = actor
    if new_status == PublicationStatus.PUBLISHED:
        subject.published_at = now
        subject.archived_at = None
        action = "SUBJECT_PUBLISHED"
    elif new_status == PublicationStatus.ARCHIVED:
        subject.archived_at = now
        action = "SUBJECT_UNPUBLISHED"
    else:
        action = "SUBJECT_UNPUBLISHED"
    subject.save()

    record_audit_event(
        action=action,
        event_category=AuditLog.EventCategory.ADMIN,
        actor=actor,
        request=request,
        target_object_type="Subject",
        target_object_id=subject.id,
        previous_values={"status": prev_status},
        updated_values={"status": new_status},
    )
    invalidate_learning_catalog_caches(subject_id=str(subject.id))
    return subject


@transaction.atomic
def create_topic(*, data: dict, actor, request=None) -> Topic:
    topic = Topic.objects.create(**data)
    record_audit_event(
        action="TOPIC_CREATED",
        event_category=AuditLog.EventCategory.ADMIN,
        actor=actor,
        request=request,
        target_object_type="Topic",
        target_object_id=topic.id,
        updated_values={
            "title": topic.title,
            "subject_id": str(topic.subject_id),
            "status": topic.status,
        },
    )
    invalidate_learning_catalog_caches(subject_id=str(topic.subject_id))
    return topic


@transaction.atomic
def update_topic(*, topic: Topic, data: dict, actor, request=None) -> Topic:
    prev = {"title": topic.title, "status": topic.status, "display_order": topic.display_order}
    for k, v in data.items():
        setattr(topic, k, v)
    topic.save()
    record_audit_event(
        action="TOPIC_UPDATED",
        event_category=AuditLog.EventCategory.ADMIN,
        actor=actor,
        request=request,
        target_object_type="Topic",
        target_object_id=topic.id,
        previous_values=prev,
        updated_values={
            "title": topic.title,
            "status": topic.status,
            "display_order": topic.display_order,
        },
    )
    invalidate_learning_catalog_caches(subject_id=str(topic.subject_id))
    return topic


@transaction.atomic
def create_learning_sheet(*, data: dict, actor, request=None) -> LearningSheet:
    sheet = LearningSheet.objects.create(**data)
    record_audit_event(
        action="LEARNING_SHEET_CREATED",
        event_category=AuditLog.EventCategory.ADMIN,
        actor=actor,
        request=request,
        target_object_type="LearningSheet",
        target_object_id=sheet.id,
        updated_values={"title": sheet.title, "status": sheet.status},
    )
    invalidate_learning_catalog_caches(
        subject_id=str(sheet.topic.subject_id), sheet_id=str(sheet.id)
    )
    return sheet


@transaction.atomic
def update_learning_sheet(
    *, sheet: LearningSheet, data: dict, actor, request=None
) -> LearningSheet:
    prev = {"title": sheet.title, "status": sheet.status}
    for k, v in data.items():
        setattr(sheet, k, v)
    sheet.save()
    record_audit_event(
        action="LEARNING_SHEET_UPDATED",
        event_category=AuditLog.EventCategory.ADMIN,
        actor=actor,
        request=request,
        target_object_type="LearningSheet",
        target_object_id=sheet.id,
        previous_values=prev,
        updated_values={"title": sheet.title, "status": sheet.status},
    )
    invalidate_learning_catalog_caches(
        subject_id=str(sheet.topic.subject_id), sheet_id=str(sheet.id)
    )
    return sheet


@transaction.atomic
def create_resource(*, data: dict, actor, request=None) -> Resource:
    resource = Resource.objects.create(**data)
    record_audit_event(
        action="RESOURCE_CREATED",
        event_category=AuditLog.EventCategory.ADMIN,
        actor=actor,
        request=request,
        target_object_type="Resource",
        target_object_id=resource.id,
        updated_values={
            "title": resource.title,
            "type": resource.resource_type,
            "status": resource.status,
        },
    )
    invalidate_learning_catalog_caches(
        subject_id=str(resource.learning_sheet.topic.subject_id),
        sheet_id=str(resource.learning_sheet_id),
    )
    return resource


@transaction.atomic
def update_resource(*, resource: Resource, data: dict, actor, request=None) -> Resource:
    prev = {"title": resource.title, "status": resource.status}
    for k, v in data.items():
        setattr(resource, k, v)
    resource.save()
    action = (
        "RESOURCE_ARCHIVED" if resource.status == PublicationStatus.ARCHIVED else "RESOURCE_UPDATED"
    )
    record_audit_event(
        action=action,
        event_category=AuditLog.EventCategory.ADMIN,
        actor=actor,
        request=request,
        target_object_type="Resource",
        target_object_id=resource.id,
        previous_values=prev,
        updated_values={"title": resource.title, "status": resource.status},
    )
    invalidate_learning_catalog_caches(
        subject_id=str(resource.learning_sheet.topic.subject_id),
        sheet_id=str(resource.learning_sheet_id),
    )
    return resource


@transaction.atomic
def reorder_content_items(*, model_cls, ordered_ids: list, actor, request=None) -> int:
    """Atomically persist display_order for an ordered list of UUIDs."""
    objects = {
        str(obj.id): obj for obj in model_cls.objects.filter(id__in=ordered_ids).select_for_update()
    }
    updated = []
    for idx, item_id in enumerate(ordered_ids):
        obj = objects.get(str(item_id))
        if obj and obj.display_order != idx:
            obj.display_order = idx
            updated.append(obj)
    if updated:
        model_cls.objects.bulk_update(updated, ["display_order"])

    record_audit_event(
        action="CONTENT_REORDERED",
        event_category=AuditLog.EventCategory.ADMIN,
        actor=actor,
        request=request,
        target_object_type=model_cls.__name__,
        metadata={"ordered_ids": [str(i) for i in ordered_ids]},
    )
    invalidate_learning_catalog_caches()
    return len(updated)
