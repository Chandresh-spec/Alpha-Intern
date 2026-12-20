"""Root URL configuration for Alpha Intern."""

from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView

from apps.common.views import LivenessView, MetricsView, ReadinessView

admin.site.site_header = "Alpha Intern Operations Admin"
admin.site.site_title = "Alpha Intern Admin"
admin.site.index_title = "Platform Administration"

api_v1_patterns = [
    path("auth/", include("apps.authentication.urls")),
    path("users/", include("apps.accounts.urls")),
    path("dashboard/", include("apps.dashboard.urls")),
    path("", include("apps.learning.urls")),
    path("progress/", include("apps.progress.urls")),
    path("roadmaps/", include("apps.roadmaps.urls")),
    path("payments/", include("apps.payments.urls")),
    path("admin/", include("apps.common.admin_urls")),
]

urlpatterns = [
    path(f"{settings.DJANGO_ADMIN_URL_PATH}/", admin.site.urls),
    path("health/live/", LivenessView.as_view(), name="health-live"),
    path("health/ready/", ReadinessView.as_view(), name="health-ready"),
    path("metrics/", MetricsView.as_view(), name="metrics"),
    path("api/v1/", include(api_v1_patterns)),
]

if settings.ENABLE_API_DOCS:
    urlpatterns += [
        path("api/v1/schema/", SpectacularAPIView.as_view(), name="schema"),
        path("api/v1/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
        path("api/v1/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
    ]
