"""Explicit audit logging service."""

import logging
from typing import Any

from django.conf import settings

from apps.audit.models import AuditLog
from apps.common.logging import get_request_id, sanitize_dict
from apps.common.rate_limiter import get_client_ip

logger = logging.getLogger(__name__)


def record_audit_event(
    *,
    action: str,
    event_category: str,
    outcome: str = AuditLog.Outcome.SUCCESS,
    actor=None,
    request=None,
    target_object_type: str = "",
    target_object_id: str = "",
    session_id=None,
    previous_values: dict[str, Any] | None = None,
    updated_values: dict[str, Any] | None = None,
    metadata: dict[str, Any] | None = None,
) -> AuditLog:
    """Create a sanitized append-only audit log entry."""
    request_id = get_request_id()
    ip_address = None
    user_agent = ""

    if request is not None:
        request_id = getattr(request, "request_id", request_id)
        if getattr(settings, "AUDIT_STORE_IP_ADDRESS", True):
            ip_address = get_client_ip(request)
        user_agent = (request.META.get("HTTP_USER_AGENT") or "")[:512]
        if actor is None:
            req_user = getattr(request, "user", None)
            if getattr(req_user, "is_authenticated", False):
                actor = req_user

    safe_prev = sanitize_dict(previous_values) if previous_values is not None else None
    safe_next = sanitize_dict(updated_values) if updated_values is not None else None
    safe_meta = sanitize_dict(metadata) if metadata is not None else {}

    entry = AuditLog.objects.create(
        actor=actor
        if getattr(actor, "is_authenticated", True) and getattr(actor, "pk", None)
        else None,
        action=action,
        event_category=event_category,
        target_object_type=target_object_type,
        target_object_id=str(target_object_id) if target_object_id else "",
        outcome=outcome,
        request_id=request_id or "",
        session_id=session_id,
        ip_address=ip_address,
        user_agent=user_agent,
        previous_values=safe_prev,
        updated_values=safe_next,
        metadata=safe_meta,
    )
    return entry
