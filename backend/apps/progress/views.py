"""Student progress tracking and heatmap API views."""

from django.utils import timezone
from rest_framework import exceptions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsVerifiedActiveUser
from apps.common.cache import invalidate_user_progress_caches
from apps.learning.selectors import (
    get_published_resource_by_id,
    get_published_topic_by_id,
)
from apps.progress.models import DailyPlanTask, ResourceBookmark
from apps.progress.selectors import (
    get_continue_learning_items,
    get_or_init_today_plan,
    get_user_heatmap,
    get_user_overall_progress,
    get_user_subject_completion,
    get_user_topic_progress_map,
)
from apps.progress.serializers import (
    DailyPlanTaskSerializer,
    ResourceBookmarkSerializer,
    ResourceProgressUpdateSerializer,
)
from apps.progress.services import get_user_local_date, set_resource_completion


class OverallProgressView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def get(self, request):
        return Response(get_user_overall_progress(user=request.user))


class SubjectProgressView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def get(self, request, subject_id):
        from apps.learning.models import PublicationStatus, Subject

        subject = Subject.objects.filter(id=subject_id, status=PublicationStatus.PUBLISHED).first()
        if not subject:
            raise exceptions.NotFound("Subject not found.")
        return Response(
            {
                "subject_id": str(subject.id),
                "title": subject.title,
                "slug": subject.slug,
                **get_user_subject_completion(user=request.user, subject_id=subject.id),
            }
        )


class TopicProgressView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def get(self, request, topic_id):
        topic = get_published_topic_by_id(topic_id)
        if not topic:
            raise exceptions.NotFound("Topic not found.")
        topic_map = get_user_topic_progress_map(user=request.user, subject_id=topic.subject_id)
        return Response(
            {
                "topic_id": str(topic.id),
                "title": topic.title,
                "completion_percentage": topic_map.get(str(topic.id), 0.0),
            }
        )


class ResourceProgressUpdateView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def put(self, request, resource_id):
        resource = get_published_resource_by_id(resource_id)
        if not resource:
            raise exceptions.NotFound("Resource not found.")
        serializer = ResourceProgressUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        progress = set_resource_completion(
            user=request.user,
            resource=resource,
            is_completed=serializer.validated_data["is_completed"],
        )
        return Response(
            {
                "resource_id": str(resource.id),
                "is_completed": progress.is_completed,
                "first_completed_at": progress.first_completed_at,
                "last_completed_at": progress.last_completed_at,
                "last_accessed_at": progress.last_accessed_at,
            },
            status=status.HTTP_200_OK,
        )


class ActivityHeatmapView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def get(self, request):
        year_param = request.query_params.get("year")
        year = None
        if year_param:
            try:
                year = int(year_param)
                if year < 2020 or year > 2100:
                    raise ValueError
            except ValueError as exc:
                raise exceptions.ValidationError({"year": "Invalid year parameter."}) from exc
        return Response(get_user_heatmap(user=request.user, year=year))


class ContinueLearningView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def get(self, request):
        items = get_continue_learning_items(user=request.user)
        return Response({"results": items})


class DailyPlanListCreateView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def get(self, request):
        tasks = get_or_init_today_plan(user=request.user)
        return Response({"results": DailyPlanTaskSerializer(tasks, many=True).data})

    def post(self, request):
        serializer = DailyPlanTaskSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        today = get_user_local_date(request.user, timezone.now())
        count = DailyPlanTask.objects.filter(user=request.user, task_date=today).count()
        task = DailyPlanTask.objects.create(
            user=request.user,
            title=serializer.validated_data["title"],
            is_completed=serializer.validated_data.get("is_completed", False),
            task_date=today,
            display_order=count + 1,
        )
        invalidate_user_progress_caches(str(request.user.id))
        return Response(DailyPlanTaskSerializer(task).data, status=status.HTTP_201_CREATED)


class DailyPlanDetailView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def patch(self, request, task_id):
        task = DailyPlanTask.objects.filter(id=task_id, user=request.user).first()
        if not task:
            raise exceptions.NotFound("Plan task not found.")
        serializer = DailyPlanTaskSerializer(task, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        invalidate_user_progress_caches(str(request.user.id))
        return Response(serializer.data)

    def delete(self, request, task_id):
        task = DailyPlanTask.objects.filter(id=task_id, user=request.user).first()
        if not task:
            raise exceptions.NotFound("Plan task not found.")
        task.delete()
        invalidate_user_progress_caches(str(request.user.id))
        return Response(status=status.HTTP_204_NO_CONTENT)


class BookmarkListView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def get(self, request):
        rows = (
            ResourceBookmark.objects.filter(user=request.user)
            .select_related(
                "resource",
                "resource__learning_sheet",
                "resource__learning_sheet__topic",
                "resource__learning_sheet__topic__subject",
            )
            .order_by("-created_at")
        )
        return Response({"results": ResourceBookmarkSerializer(rows, many=True).data})


class BookmarkToggleView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def post(self, request, resource_id):
        resource = get_published_resource_by_id(resource_id)
        if not resource:
            raise exceptions.NotFound("Resource not found.")
        existing = ResourceBookmark.objects.filter(user=request.user, resource=resource).first()
        if existing:
            existing.delete()
            bookmarked = False
        else:
            ResourceBookmark.objects.create(user=request.user, resource=resource)
            bookmarked = True
        invalidate_user_progress_caches(str(request.user.id))
        return Response({"resource_id": str(resource.id), "bookmarked": bookmarked})
