from django.urls import path

from apps.roadmaps.views import (
    RoadmapDetailView,
    RoadmapListView,
    RoadmapProgressView,
    RoadmapStepProgressUpdateView,
)

urlpatterns = [
    path("", RoadmapListView.as_view(), name="roadmap-list"),
    path(
        "steps/<uuid:step_id>/progress/",
        RoadmapStepProgressUpdateView.as_view(),
        name="roadmap-step-progress",
    ),
    path("<slug:slug>/", RoadmapDetailView.as_view(), name="roadmap-detail"),
    path("<uuid:roadmap_id>/progress/", RoadmapProgressView.as_view(), name="roadmap-progress"),
]
