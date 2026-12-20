"""Payment models supporting provider abstraction, idempotency, and state machine safety."""

from decimal import Decimal

from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedUUIDModel


class PaymentStatus(models.TextChoices):
    CREATED = "CREATED", "Created"
    PENDING = "PENDING", "Pending"
    SUCCESS = "SUCCESS", "Success"
    FAILED = "FAILED", "Failed"
    CANCELLED = "CANCELLED", "Cancelled"
    REFUNDED = "REFUNDED", "Refunded"


VALID_PAYMENT_TRANSITIONS: dict[str, set[str]] = {
    PaymentStatus.CREATED: {
        PaymentStatus.PENDING,
        PaymentStatus.SUCCESS,
        PaymentStatus.FAILED,
        PaymentStatus.CANCELLED,
    },
    PaymentStatus.PENDING: {
        PaymentStatus.SUCCESS,
        PaymentStatus.FAILED,
        PaymentStatus.CANCELLED,
    },
    PaymentStatus.SUCCESS: {
        PaymentStatus.REFUNDED,
    },
    PaymentStatus.FAILED: set(),
    PaymentStatus.CANCELLED: set(),
    PaymentStatus.REFUNDED: set(),
}


class PaymentOrder(TimeStampedUUIDModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="payment_orders",
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    currency = models.CharField(max_length=10, default="INR")
    provider = models.CharField(max_length=32, default="DUMMY")
    status = models.CharField(
        max_length=20,
        choices=PaymentStatus.choices,
        default=PaymentStatus.CREATED,
        db_index=True,
    )
    idempotency_key = models.CharField(max_length=128)
    plan_code = models.CharField(max_length=64, default="V1_DUMMY_TEST")
    description = models.CharField(max_length=255, default="Alpha Intern V1 Simulated Test Payment")
    is_test_payment = models.BooleanField(default=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "idempotency_key"], name="uniq_user_payment_idempotency"
            ),
            models.CheckConstraint(
                condition=models.Q(amount__gte=0), name="chk_payment_amount_non_negative"
            ),
        ]
        indexes = [
            models.Index(fields=["user", "created_at"]),
        ]

    def __str__(self) -> str:
        return f"Order {self.id} ({self.amount} {self.currency} - {self.status})"


class PaymentTransaction(TimeStampedUUIDModel):
    order = models.ForeignKey(
        PaymentOrder,
        on_delete=models.PROTECT,
        related_name="transactions",
    )
    provider_transaction_reference = models.CharField(max_length=128, unique=True)
    status = models.CharField(
        max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PENDING
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=10, default="INR")
    is_test_payment = models.BooleanField(default=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["provider_transaction_reference"]),
        ]


class PaymentEvent(TimeStampedUUIDModel):
    class ProcessingStatus(models.TextChoices):
        RECEIVED = "RECEIVED", "Received"
        PROCESSED = "PROCESSED", "Processed"
        IGNORED_DUPLICATE = "IGNORED_DUPLICATE", "Ignored Duplicate"
        FAILED = "FAILED", "Failed"

    provider_event_id = models.CharField(max_length=128, unique=True)
    order = models.ForeignKey(
        PaymentOrder,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="events",
    )
    payment_reference = models.CharField(max_length=128, blank=True)
    event_type = models.CharField(max_length=64)
    processing_status = models.CharField(
        max_length=32,
        choices=ProcessingStatus.choices,
        default=ProcessingStatus.RECEIVED,
    )
    payload = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-created_at"]
