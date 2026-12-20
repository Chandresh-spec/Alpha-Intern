from django.urls import path

from apps.payments.views import AdminPaymentOrderListView

urlpatterns = [
    path("", AdminPaymentOrderListView.as_view(), name="admin-payments"),
]
