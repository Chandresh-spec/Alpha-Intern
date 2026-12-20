from django.urls import path

from apps.payments.views import (
    DummyPaymentSimulateView,
    PaymentOrderDetailView,
    PaymentOrderListCreateView,
)

urlpatterns = [
    path("orders/", PaymentOrderListCreateView.as_view(), name="payment-orders"),
    path("orders/<uuid:pk>/", PaymentOrderDetailView.as_view(), name="payment-order-detail"),
    path(
        "dummy/<uuid:order_id>/simulate/",
        DummyPaymentSimulateView.as_view(),
        name="payment-dummy-simulate",
    ),
]
