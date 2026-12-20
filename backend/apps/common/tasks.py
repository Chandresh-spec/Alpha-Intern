"""Background tasks for transactional outbox processing."""

import logging

from celery import shared_task
from django.db import transaction
from django.utils import timezone

from apps.common.models import OutboxEvent

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3, default_retry_delay=30)
def process_outbox_events(self):
    """Process pending outbox events idempotently."""
    now = timezone.now()
    processed_count = 0

    with transaction.atomic():
        pending = list(
            OutboxEvent.objects.select_for_update(skip_locked=True)
            .filter(status=OutboxEvent.Status.PENDING, attempts__lt=5)
            .order_by("created_at")[:50]
        )
        for event in pending:
            event.status = OutboxEvent.Status.PROCESSING
            event.attempts += 1
            event.save(update_fields=["status", "attempts", "updated_at"])

    for event in pending:
        try:
            _dispatch_outbox_event(event)
            OutboxEvent.objects.filter(id=event.id).update(
                status=OutboxEvent.Status.PROCESSED,
                processed_at=now,
            )
            processed_count += 1
        except Exception as exc:
            logger.exception("Failed outbox event %s: %s", event.id, exc)
            OutboxEvent.objects.filter(id=event.id).update(
                status=(
                    OutboxEvent.Status.FAILED if event.attempts >= 5 else OutboxEvent.Status.PENDING
                ),
                last_error=str(exc)[:1000],
            )
    return {"processed": processed_count}


def _dispatch_outbox_event(event: OutboxEvent) -> None:
    if event.event_type == "WELCOME_EMAIL":
        from apps.authentication.tasks import send_welcome_email

        send_welcome_email.delay(
            email=event.payload["email"],
            full_name=event.payload.get("full_name", "Student"),
        )
    elif event.event_type == "CACHE_INVALIDATE":
        from apps.common.cache import invalidate_cache_keys

        invalidate_cache_keys(*event.payload.get("keys", []))
