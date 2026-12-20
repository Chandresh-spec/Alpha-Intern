"""Atomic, idempotent payment order and dummy simulation services."""

import uuid
from decimal import Decimal

from django.conf import settings
from django.db import IntegrityError, transaction
from rest_framework import exceptions

from apps.audit.models import AuditLog
from apps.audit.services import record_audit_event
from apps.common.rate_limiter import enforce_rate_limit
from apps.payments.models import (
    VALID_PAYMENT_TRANSITIONS,
    PaymentEvent,
    PaymentOrder,
    PaymentStatus,
    PaymentTransaction,
)
from apps.payments.providers import get_payment_provider

# Server-authoritative V1 test plans (client cannot dictate arbitrary amounts)
SERVER_PLAN_CATALOG: dict[str, tuple[Decimal, str, str]] = {
    "V1_DUMMY_FREE": (Decimal("0.00"), "INR", "Alpha Intern V1 Free Access Verification (Test)"),
    "V1_DUMMY_SUPPORTER": (
        Decimal("499.00"),
        "INR",
        "Alpha Intern V1 Simulated Checkout Test (INR 499)",
    ),
}


def ensure_dummy_payments_enabled() -> None:
    if not getattr(settings, "DUMMY_PAYMENTS_ENABLED", False):
        raise exceptions.PermissionDenied(
            "Dummy payment checkout endpoints are disabled in this environment."
        )


def create_payment_order(
    *,
    user,
    plan_code: str,
    idempotency_key: str,
    request=None,
) -> tuple[PaymentOrder, bool]:
    """Create or idempotently return an existing test PaymentOrder."""
    ensure_dummy_payments_enabled()
    enforce_rate_limit("payment_create", str(user.id))

    if plan_code not in SERVER_PLAN_CATALOG:
        raise exceptions.ValidationError({"plan_code": "Unknown payment plan code."})

    if not idempotency_key or len(idempotency_key) > 128:
        raise exceptions.ValidationError({"idempotency_key": "Valid Idempotency-Key is required."})

    existing = PaymentOrder.objects.filter(user=user, idempotency_key=idempotency_key).first()
    if existing:
        return existing, False

    amount, currency, description = SERVER_PLAN_CATALOG[plan_code]
    provider = get_payment_provider("DUMMY")

    try:
        with transaction.atomic():
            order = PaymentOrder.objects.create(
                user=user,
                amount=amount,
                currency=currency,
                provider=provider.name,
                status=PaymentStatus.CREATED,
                idempotency_key=idempotency_key,
                plan_code=plan_code,
                description=f"[TEST PAYMENT] {description}",
                is_test_payment=True,
            )
            init_res = provider.initiate_order(
                order_id=str(order.id),
                amount=amount,
                currency=currency,
            )
            PaymentTransaction.objects.create(
                order=order,
                provider_transaction_reference=init_res.provider_reference,
                status=PaymentStatus.PENDING,
                amount=amount,
                currency=currency,
                is_test_payment=True,
                metadata={"label": "TEST_PAYMENT"},
            )
            order.status = PaymentStatus.PENDING
            order.save(update_fields=["status", "updated_at"])

            record_audit_event(
                action="PAYMENT_CREATED",
                event_category=AuditLog.EventCategory.PAYMENT,
                actor=user,
                request=request,
                target_object_type="PaymentOrder",
                target_object_id=order.id,
                updated_values={
                    "amount": str(order.amount),
                    "currency": order.currency,
                    "status": order.status,
                    "is_test_payment": True,
                },
            )
            return order, True
    except IntegrityError:
        existing = PaymentOrder.objects.get(user=user, idempotency_key=idempotency_key)
        return existing, False


@transaction.atomic
def process_dummy_simulation(
    *,
    user,
    order_id,
    scenario: str,
    provider_event_id: str | None = None,
    request=None,
) -> tuple[PaymentOrder, bool]:
    """Atomically transition a dummy payment order with duplicate-event protection."""
    ensure_dummy_payments_enabled()

    scenario_map = {
        "SUCCESS": (PaymentStatus.SUCCESS, "PAYMENT_SUCCEEDED"),
        "FAILED": (PaymentStatus.FAILED, "PAYMENT_FAILED"),
        "CANCELLED": (PaymentStatus.CANCELLED, "PAYMENT_CANCELLED"),
        "REFUNDED": (PaymentStatus.REFUNDED, "PAYMENT_REFUNDED"),
    }
    if scenario not in scenario_map:
        raise exceptions.ValidationError({"scenario": "Unsupported simulation scenario."})

    target_status, audit_action = scenario_map[scenario]
    event_id = provider_event_id or f"dummy_evt_{uuid.uuid4().hex}"

    # Duplicate callback/event protection
    existing_event = PaymentEvent.objects.filter(provider_event_id=event_id).first()
    if existing_event:
        order = PaymentOrder.objects.get(id=order_id)
        return order, True

    order = PaymentOrder.objects.select_for_update().filter(id=order_id).first()
    if not order:
        raise exceptions.NotFound("Payment order not found.")
    if str(order.user_id) != str(user.id) and not user.is_platform_admin:
        raise exceptions.PermissionDenied("You do not have access to this payment order.")

    allowed_next = VALID_PAYMENT_TRANSITIONS.get(order.status, set())
    if target_status not in allowed_next:
        raise exceptions.ValidationError(
            {"detail": f"Invalid payment status transition from {order.status} to {target_status}."}
        )

    prev_status = order.status
    provider = get_payment_provider(order.provider)
    sim_res = provider.simulate_outcome(order_id=str(order.id), outcome=target_status)

    try:
        with transaction.atomic():
            event = PaymentEvent.objects.create(
                provider_event_id=event_id,
                order=order,
                payment_reference=sim_res.provider_reference,
                event_type=audit_action,
                processing_status=PaymentEvent.ProcessingStatus.PROCESSED,
                payload={"scenario": scenario, "is_test_payment": True},
            )
    except IntegrityError:
        return order, True

    PaymentTransaction.objects.create(
        order=order,
        provider_transaction_reference=sim_res.provider_reference,
        status=target_status,
        amount=order.amount,
        currency=order.currency,
        is_test_payment=True,
        metadata={"event_id": str(event.id), "label": "TEST_PAYMENT"},
    )

    order.status = target_status
    order.save(update_fields=["status", "updated_at"])

    record_audit_event(
        action=audit_action,
        event_category=AuditLog.EventCategory.PAYMENT,
        actor=user,
        request=request,
        target_object_type="PaymentOrder",
        target_object_id=order.id,
        previous_values={"status": prev_status},
        updated_values={"status": target_status, "is_test_payment": True},
        metadata={"provider_event_id": event_id},
    )
    return order, False
