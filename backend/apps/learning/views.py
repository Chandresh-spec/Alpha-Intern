"""Student-facing learning API views."""

from django.db.models import Prefetch, Q
from rest_framework import exceptions, generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsVerifiedActiveUser
from apps.authentication.authentication import OptionalCookieJWTAuthentication
from apps.common.validators import extract_youtube_video_id
from apps.learning.models import LearningSheet, PublicationStatus, Resource, Subject, Topic
from apps.learning.selectors import (
    get_published_resource_by_id,
    get_published_sheet_by_id,
    get_published_subject_by_slug,
    get_published_subjects_data,
    get_published_topic_by_id,
    get_published_topics_qs,
)
from apps.learning.serializers import (
    LearningSheetDetailSerializer,
    LearningSheetListSerializer,
    ResourceSerializer,
    SubjectSerializer,
    TopicSerializer,
)
from apps.progress.models import ResourceBookmark
from apps.progress.selectors import (
    get_user_resource_progress_map,
    get_user_subject_completion,
    get_user_topic_progress_map,
)
from apps.progress.services import record_resource_access


class SubjectListView(APIView):
    """List all published subjects (cached)."""

    authentication_classes = [OptionalCookieJWTAuthentication]
    permission_classes = [AllowAny]

    def get(self, request):
        subjects = get_published_subjects_data()
        user = getattr(request, "user", None)
        if getattr(user, "is_authenticated", False) and user.can_login:
            enriched = []
            for s in subjects:
                prog = get_user_subject_completion(user=user, subject_id=s["id"])
                enriched.append({**s, **prog})
            return Response({"results": enriched})
        return Response({"results": subjects})


class SubjectDetailView(APIView):
    authentication_classes = [OptionalCookieJWTAuthentication]
    permission_classes = [AllowAny]

    def get(self, request, slug: str):
        subject = get_published_subject_by_slug(slug)
        if not subject:
            raise exceptions.NotFound("Subject not found.")
        data = SubjectSerializer(subject).data
        user = getattr(request, "user", None)
        if getattr(user, "is_authenticated", False) and user.can_login:
            data.update(get_user_subject_completion(user=user, subject_id=subject.id))
        return Response(data)


class SubjectTopicsView(APIView):
    authentication_classes = [OptionalCookieJWTAuthentication]
    permission_classes = [AllowAny]

    def get(self, request, slug: str):
        subject = get_published_subject_by_slug(slug)
        if not subject:
            raise exceptions.NotFound("Subject not found.")
        topics = list(get_published_topics_qs(subject.id))
        topic_progress_map = {}
        user = getattr(request, "user", None)
        if getattr(user, "is_authenticated", False) and user.can_login:
            topic_progress_map = get_user_topic_progress_map(user=user, subject_id=subject.id)
        serializer = TopicSerializer(
            topics,
            many=True,
            context={"topic_progress_map": topic_progress_map},
        )
        return Response({"subject": SubjectSerializer(subject).data, "topics": serializer.data})


class TopicDetailView(APIView):
    authentication_classes = [OptionalCookieJWTAuthentication]
    permission_classes = [AllowAny]

    def get(self, request, topic_id):
        topic = get_published_topic_by_id(topic_id)
        if not topic:
            raise exceptions.NotFound("Topic not found.")
        topic_progress_map = {}
        user = getattr(request, "user", None)
        if getattr(user, "is_authenticated", False) and user.can_login:
            topic_progress_map = get_user_topic_progress_map(user=user, subject_id=topic.subject_id)
        return Response(
            TopicSerializer(topic, context={"topic_progress_map": topic_progress_map}).data
        )


class TopicSheetsView(generics.ListAPIView):
    authentication_classes = [OptionalCookieJWTAuthentication]
    permission_classes = [AllowAny]
    serializer_class = LearningSheetListSerializer

    def get_queryset(self):
        topic = get_published_topic_by_id(self.kwargs["topic_id"])
        if not topic:
            raise exceptions.NotFound("Topic not found.")
        return topic.learning_sheets.filter(status="PUBLISHED").order_by("display_order", "title")


class LearningSheetDetailView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def get(self, request, sheet_id):
        sheet = get_published_sheet_by_id(sheet_id)
        if not sheet:
            raise exceptions.NotFound("Learning sheet not found.")
        resource_ids = [r.id for r in sheet.resources.all()]
        progress_map = get_user_resource_progress_map(user=request.user, resource_ids=resource_ids)
        serializer = LearningSheetDetailSerializer(
            sheet,
            context={"progress_map": progress_map},
        )
        return Response(serializer.data)


class ResourceDetailView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def get(self, request, resource_id):
        resource = get_published_resource_by_id(resource_id)
        if not resource:
            raise exceptions.NotFound("Resource not found.")
        progress_map = get_user_resource_progress_map(user=request.user, resource_ids=[resource.id])
        return Response(ResourceSerializer(resource, context={"progress_map": progress_map}).data)


class ResourceAccessView(APIView):
    """Track when a student opens/accesses a resource for Continue Learning (does NOT mark complete)."""

    permission_classes = [IsVerifiedActiveUser]

    def post(self, request, resource_id):
        resource = get_published_resource_by_id(resource_id)
        if not resource:
            raise exceptions.NotFound("Resource not found.")
        progress = record_resource_access(user=request.user, resource=resource)
        return Response(
            {
                "resource_id": str(resource.id),
                "last_accessed_at": progress.last_accessed_at,
                "is_completed": progress.is_completed,
            },
            status=status.HTTP_200_OK,
        )


class SubjectLearningSheetView(APIView):
    """Unified topic-wise learning sheet view matching the structured subject sheet UI."""

    authentication_classes = [OptionalCookieJWTAuthentication]
    permission_classes = [AllowAny]

    def get(self, request, slug: str):
        subject = get_published_subject_by_slug(slug)
        if not subject:
            raise exceptions.NotFound("Subject not found.")

        topics = list(
            Topic.objects.filter(
                subject=subject,
                status=PublicationStatus.PUBLISHED,
            )
            .filter(Q(parent__isnull=True) | Q(parent__status=PublicationStatus.PUBLISHED))
            .prefetch_related(
                Prefetch(
                    "learning_sheets",
                    queryset=LearningSheet.objects.filter(status=PublicationStatus.PUBLISHED)
                    .prefetch_related(
                        Prefetch(
                            "resources",
                            queryset=Resource.objects.filter(
                                status=PublicationStatus.PUBLISHED
                            ).order_by("display_order", "title"),
                        )
                    )
                    .order_by("display_order", "title"),
                )
            )
            .order_by("display_order", "title")
        )

        all_resources: list[Resource] = []
        for t in topics:
            for sh in t.learning_sheets.all():
                all_resources.extend(sh.resources.all())

        user = getattr(request, "user", None)
        is_authed = bool(getattr(user, "is_authenticated", False) and user.can_login)
        progress_map = (
            get_user_resource_progress_map(user=user, resource_ids=[r.id for r in all_resources])
            if is_authed
            else {}
        )
        bookmarked_ids = (
            set(
                str(x)
                for x in ResourceBookmark.objects.filter(
                    user=user, resource_id__in=[r.id for r in all_resources]
                ).values_list("resource_id", flat=True)
            )
            if is_authed
            else set()
        )

        topic_rows = []
        completed_topics = 0
        total_req = 0
        completed_req = 0

        for t in topics:
            sheets = list(t.learning_sheets.all())
            resources_payload = []
            t_req = 0
            t_comp = 0
            for sh in sheets:
                for res in sh.resources.all():
                    rec = progress_map.get(str(res.id))
                    done = bool(rec and rec.is_completed)
                    if res.is_required:
                        t_req += 1
                        total_req += 1
                        if done:
                            t_comp += 1
                            completed_req += 1
                    resources_payload.append(
                        {
                            "id": str(res.id),
                            "learning_sheet_id": str(sh.id),
                            "learning_sheet_title": sh.title,
                            "title": res.title,
                            "description": res.description,
                            "resource_type": res.resource_type,
                            "external_url": res.external_url,
                            "youtube_video_id": (
                                extract_youtube_video_id(res.external_url)
                                if res.resource_type == Resource.ResourceType.VIDEO
                                else None
                            ),
                            "difficulty": res.difficulty,
                            "estimated_duration_minutes": res.estimated_duration_minutes,
                            "is_required": res.is_required,
                            "is_completed": done,
                            "is_bookmarked": str(res.id) in bookmarked_ids,
                        }
                    )

            t_pct = round((t_comp / t_req) * 100, 2) if t_req > 0 else 0.0
            if t_req > 0 and t_comp == t_req:
                completed_topics += 1

            topic_rows.append(
                {
                    "id": str(t.id),
                    "title": t.title,
                    "slug": t.slug,
                    "parent": str(t.parent_id) if t.parent_id else None,
                    "description": t.description,
                    "display_order": t.display_order,
                    "total_required": t_req,
                    "completed_required": t_comp,
                    "completion_percentage": t_pct,
                    "is_completed": t_req > 0 and t_comp == t_req,
                    "sheets": [
                        {"id": str(sh.id), "title": sh.title, "description": sh.description}
                        for sh in sheets
                    ],
                    "resources": resources_payload,
                }
            )

        total_topics = len(topic_rows)
        pending_topics = max(0, total_topics - completed_topics)
        subj_pct = round((completed_req / total_req) * 100, 2) if total_req > 0 else 0.0

        return Response(
            {
                "subject": SubjectSerializer(subject).data,
                "stats": {
                    "total_topics": total_topics,
                    "completed_topics": completed_topics,
                    "pending_topics": pending_topics,
                    "total_resources": total_req,
                    "completed_resources": completed_req,
                    "completion_percentage": subj_pct,
                },
                "topics": topic_rows,
            }
        )


class GlobalSearchView(APIView):
    """Search published subjects, topics, sheets, and resources for Ctrl+K quick jump."""

    authentication_classes = [OptionalCookieJWTAuthentication]
    permission_classes = [AllowAny]

    def get(self, request):
        q = (request.query_params.get("q") or "").strip()
        if len(q) < 2:
            return Response({"subjects": [], "topics": [], "resources": []})

        subjects = Subject.objects.filter(
            status=PublicationStatus.PUBLISHED, title__icontains=q
        ).order_by("display_order")[:5]

        topics = (
            Topic.objects.filter(
                status=PublicationStatus.PUBLISHED,
                subject__status=PublicationStatus.PUBLISHED,
                title__icontains=q,
            )
            .select_related("subject")
            .order_by("display_order")[:8]
        )

        resources = (
            Resource.objects.filter(
                status=PublicationStatus.PUBLISHED,
                learning_sheet__status=PublicationStatus.PUBLISHED,
                learning_sheet__topic__status=PublicationStatus.PUBLISHED,
                learning_sheet__topic__subject__status=PublicationStatus.PUBLISHED,
                title__icontains=q,
            )
            .select_related(
                "learning_sheet",
                "learning_sheet__topic",
                "learning_sheet__topic__subject",
            )
            .order_by("display_order")[:12]
        )

        return Response(
            {
                "subjects": [{"id": str(s.id), "title": s.title, "slug": s.slug} for s in subjects],
                "topics": [
                    {
                        "id": str(t.id),
                        "title": t.title,
                        "subject_title": t.subject.title,
                        "subject_slug": t.subject.slug,
                    }
                    for t in topics
                ],
                "resources": [
                    {
                        "id": str(r.id),
                        "title": r.title,
                        "resource_type": r.resource_type,
                        "difficulty": r.difficulty,
                        "learning_sheet_id": str(r.learning_sheet_id),
                        "subject_slug": r.learning_sheet.topic.subject.slug,
                        "subject_title": r.learning_sheet.topic.subject.title,
                        "topic_title": r.learning_sheet.topic.title,
                    }
                    for r in resources
                ],
            }
        )


class PracticeProblemsView(APIView):
    """List all published practice problems across subjects with completion status."""

    authentication_classes = [OptionalCookieJWTAuthentication]
    permission_classes = [AllowAny]

    def get(self, request):
        subject_slug = (request.query_params.get("subject") or "").strip()
        difficulty = (request.query_params.get("difficulty") or "").strip().upper()
        qs = (
            Resource.objects.filter(
                resource_type=Resource.ResourceType.PROBLEM,
                status=PublicationStatus.PUBLISHED,
                learning_sheet__status=PublicationStatus.PUBLISHED,
                learning_sheet__topic__status=PublicationStatus.PUBLISHED,
                learning_sheet__topic__subject__status=PublicationStatus.PUBLISHED,
            )
            .select_related(
                "learning_sheet",
                "learning_sheet__topic",
                "learning_sheet__topic__subject",
            )
            .order_by("learning_sheet__topic__subject__display_order", "display_order")
        )
        if subject_slug:
            qs = qs.filter(learning_sheet__topic__subject__slug=subject_slug)
        if difficulty in {"EASY", "MEDIUM", "HARD"}:
            qs = qs.filter(difficulty=difficulty)

        problems = list(qs[:200])
        user = getattr(request, "user", None)
        is_authed = bool(getattr(user, "is_authenticated", False) and user.can_login)
        progress_map = (
            get_user_resource_progress_map(user=user, resource_ids=[p.id for p in problems])
            if is_authed
            else {}
        )
        return Response(
            {
                "results": [
                    {
                        "id": str(p.id),
                        "title": p.title,
                        "difficulty": p.difficulty,
                        "external_url": p.external_url,
                        "estimated_duration_minutes": p.estimated_duration_minutes,
                        "learning_sheet_id": str(p.learning_sheet_id),
                        "topic_title": p.learning_sheet.topic.title,
                        "subject_title": p.learning_sheet.topic.subject.title,
                        "subject_slug": p.learning_sheet.topic.subject.slug,
                        "is_completed": bool(
                            (rec := progress_map.get(str(p.id))) and rec.is_completed
                        ),
                    }
                    for p in problems
                ]
            }
        )
