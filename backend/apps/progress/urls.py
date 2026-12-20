from django.urls import path

from apps.progress.views import (
    ActivityHeatmapView,
    BookmarkListView,
    BookmarkToggleView,
    ContinueLearningView,
    DailyPlanDetailView,
    DailyPlanListCreateView,
    OverallProgressView,
    ResourceProgressUpdateView,
    SubjectProgressView,
    TopicProgressView,
)

urlpatterns = [
    path("", OverallProgressView.as_view(), name="progress-overall"),
    path("subjects/<uuid:subject_id>/", SubjectProgressView.as_view(), name="progress-subject"),
    path("topics/<uuid:topic_id>/", TopicProgressView.as_view(), name="progress-topic"),
    path(
        "resources/<uuid:resource_id>/",
        ResourceProgressUpdateView.as_view(),
        name="progress-resource-update",
    ),
    path("heatmap/", ActivityHeatmapView.as_view(), name="progress-heatmap"),
    path("continue-learning/", ContinueLearningView.as_view(), name="progress-continue-learning"),
    path("plan/", DailyPlanListCreateView.as_view(), name="progress-plan"),
    path("plan/<uuid:task_id>/", DailyPlanDetailView.as_view(), name="progress-plan-detail"),
    path("bookmarks/", BookmarkListView.as_view(), name="progress-bookmarks"),
    path(
        "bookmarks/<uuid:resource_id>/",
        BookmarkToggleView.as_view(),
        name="progress-bookmark-toggle",
    ),
]
