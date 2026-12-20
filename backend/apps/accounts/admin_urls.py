from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.accounts.views import AdminUserViewSet

router = DefaultRouter()
router.register("", AdminUserViewSet, basename="admin-users")

urlpatterns = [
    path("", include(router.urls)),
]
