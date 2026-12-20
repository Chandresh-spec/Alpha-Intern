from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.learning.admin_views import (
    AdminLearningSheetViewSet,
    AdminResourceViewSet,
    AdminSubjectViewSet,
    AdminTopicViewSet,
)

router = DefaultRouter()
router.register("subjects", AdminSubjectViewSet, basename="admin-subjects")
router.register("topics", AdminTopicViewSet, basename="admin-topics")
router.register("learning-sheets", AdminLearningSheetViewSet, basename="admin-learning-sheets")
router.register("resources", AdminResourceViewSet, basename="admin-resources")

urlpatterns = [
    path("", include(router.urls)),
]
