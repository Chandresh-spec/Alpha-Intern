from django.urls import path

from apps.learning.views import (
    GlobalSearchView,
    LearningSheetDetailView,
    PracticeProblemsView,
    ResourceAccessView,
    ResourceDetailView,
    SubjectDetailView,
    SubjectLearningSheetView,
    SubjectListView,
    SubjectTopicsView,
    TopicDetailView,
    TopicSheetsView,
)

urlpatterns = [
    path("search/", GlobalSearchView.as_view(), name="global-search"),
    path("practice/", PracticeProblemsView.as_view(), name="practice-problems"),
    path("subjects/", SubjectListView.as_view(), name="subject-list"),
    path("subjects/<slug:slug>/", SubjectDetailView.as_view(), name="subject-detail"),
    path("subjects/<slug:slug>/topics/", SubjectTopicsView.as_view(), name="subject-topics"),
    path("subjects/<slug:slug>/sheet/", SubjectLearningSheetView.as_view(), name="subject-sheet"),
    path("topics/<uuid:topic_id>/", TopicDetailView.as_view(), name="topic-detail"),
    path("topics/<uuid:topic_id>/sheets/", TopicSheetsView.as_view(), name="topic-sheets"),
    path(
        "learning-sheets/<uuid:sheet_id>/",
        LearningSheetDetailView.as_view(),
        name="learning-sheet-detail",
    ),
    path("resources/<uuid:resource_id>/", ResourceDetailView.as_view(), name="resource-detail"),
    path(
        "resources/<uuid:resource_id>/access/", ResourceAccessView.as_view(), name="resource-access"
    ),
]
