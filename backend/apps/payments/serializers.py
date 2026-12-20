from rest_framework import serializers

from apps.payments.models import PaymentOrder, PaymentTransaction


class PaymentTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentTransaction
        fields = [
            "id",
            "provider_transaction_reference",
            "status",
            "amount",
            "currency",
            "is_test_payment",
            "created_at",
        ]


class PaymentOrderSerializer(serializers.ModelSerializer):
    transactions = PaymentTransactionSerializer(many=True, read_only=True)
    user_email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = PaymentOrder
        fields = [
            "id",
            "user",
            "user_email",
            "amount",
            "currency",
            "provider",
            "status",
            "plan_code",
            "description",
            "is_test_payment",
            "idempotency_key",
            "transactions",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields


class CreatePaymentOrderSerializer(serializers.Serializer):
    plan_code = serializers.ChoiceField(
        choices=["V1_DUMMY_FREE", "V1_DUMMY_SUPPORTER"],
        default="V1_DUMMY_SUPPORTER",
    )
    idempotency_key = serializers.CharField(max_length=128, required=False, allow_blank=True)


class DummySimulatePaymentSerializer(serializers.Serializer):
    scenario = serializers.ChoiceField(choices=["SUCCESS", "FAILED", "CANCELLED", "REFUNDED"])
    provider_event_id = serializers.CharField(max_length=128, required=False, allow_blank=True)
