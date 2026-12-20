from django.urls import path

from apps.dashboard.views import AdminStatisticsView

urlpatterns = [
    path("", AdminStatisticsView.as_view(), name="admin-statistics"),
]
