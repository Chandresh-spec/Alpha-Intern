"""Student and admin payment views (test-only DummyPaymentProvider in V1)."""

from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsOwnerOrAdmin, IsPlatformAdmin, IsVerifiedActiveUser
from apps.payments.models import PaymentOrder
from apps.payments.serializers import (
    CreatePaymentOrderSerializer,
    DummySimulatePaymentSerializer,
    PaymentOrderSerializer,
)
from apps.payments.services import create_payment_order, process_dummy_simulation


class PaymentOrderListCreateView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def get(self, request):
        orders = (
            PaymentOrder.objects.filter(user=request.user)
            .prefetch_related("transactions")
            .order_by("-created_at")[:50]
        )
        return Response({"results": PaymentOrderSerializer(orders, many=True).data})

    def post(self, request):
        serializer = CreatePaymentOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        idempotency_key = (
            request.headers.get("Idempotency-Key")
            or serializer.validated_data.get("idempotency_key")
            or ""
        ).strip()
        order, created = create_payment_order(
            user=request.user,
            plan_code=serializer.validated_data["plan_code"],
            idempotency_key=idempotency_key,
            request=request,
        )
        return Response(
            PaymentOrderSerializer(order).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class PaymentOrderDetailView(generics.RetrieveAPIView):
    permission_classes = [IsVerifiedActiveUser, IsOwnerOrAdmin]
    serializer_class = PaymentOrderSerializer
    queryset = PaymentOrder.objects.prefetch_related("transactions").all()


class DummyPaymentSimulateView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def post(self, request, order_id):
        serializer = DummySimulatePaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order, duplicate = process_dummy_simulation(
            user=request.user,
            order_id=order_id,
            scenario=serializer.validated_data["scenario"],
            provider_event_id=serializer.validated_data.get("provider_event_id") or None,
            request=request,
        )
        data = PaymentOrderSerializer(order).data
        data["duplicate_event"] = duplicate
        return Response(data, status=status.HTTP_200_OK)


class AdminPaymentOrderListView(generics.ListAPIView):
    permission_classes = [IsPlatformAdmin]
    serializer_class = PaymentOrderSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["status", "provider", "is_test_payment"]
    search_fields = ["user__email", "idempotency_key", "plan_code"]
    ordering = ["-created_at"]
    queryset = PaymentOrder.objects.select_related("user").prefetch_related("transactions").all()
