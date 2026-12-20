from django.urls import path

from apps.dashboard.views import StudentDashboardView

urlpatterns = [
    path("", StudentDashboardView.as_view(), name="student-dashboard"),
]
