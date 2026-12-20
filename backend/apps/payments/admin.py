from django.contrib import admin

from apps.payments.models import PaymentEvent, PaymentOrder, PaymentTransaction


@admin.register(PaymentOrder)
class PaymentOrderAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "amount",
        "currency",
        "provider",
        "status",
        "is_test_payment",
        "created_at",
    )
    list_filter = ("status", "provider", "is_test_payment")
    search_fields = ("user__email", "idempotency_key")


@admin.register(PaymentTransaction)
class PaymentTransactionAdmin(admin.ModelAdmin):
    list_display = (
        "provider_transaction_reference",
        "order",
        "status",
        "amount",
        "is_test_payment",
        "created_at",
    )


@admin.register(PaymentEvent)
class PaymentEventAdmin(admin.ModelAdmin):
    list_display = ("provider_event_id", "event_type", "processing_status", "created_at")
