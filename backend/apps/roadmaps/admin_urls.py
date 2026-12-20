from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.roadmaps.views import AdminRoadmapStepViewSet, AdminRoadmapViewSet

router = DefaultRouter()
router.register("roadmaps", AdminRoadmapViewSet, basename="admin-roadmaps")
router.register("roadmap-steps", AdminRoadmapStepViewSet, basename="admin-roadmap-steps")

urlpatterns = [
    path("", include(router.urls)),
]
