from django.urls import include, path

urlpatterns = [
    path("", include("apps.learning.admin_urls")),
    path("", include("apps.roadmaps.admin_urls")),
    path("users/", include("apps.accounts.admin_urls")),
    path("audit-logs/", include("apps.audit.urls")),
    path("payments/", include("apps.payments.admin_urls")),
    path("statistics/", include("apps.dashboard.admin_urls")),
]
