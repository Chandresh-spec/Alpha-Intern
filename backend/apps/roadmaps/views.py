"""Student roadmap and admin roadmap management views."""

from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import exceptions, filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import (
    CanPublishContent,
    IsContentManagerOrAdmin,
    IsVerifiedActiveUser,
)
from apps.authentication.authentication import OptionalCookieJWTAuthentication
from apps.common.cache import invalidate_learning_catalog_caches
from apps.learning.models import PublicationStatus
from apps.learning.serializers import ReorderItemsSerializer
from apps.learning.services import reorder_content_items
from apps.roadmaps.models import Roadmap, RoadmapStep
from apps.roadmaps.selectors import get_published_roadmaps_data, get_roadmap_with_user_progress
from apps.roadmaps.serializers import (
    AdminRoadmapSerializer,
    AdminRoadmapStepSerializer,
    RoadmapStepProgressUpdateSerializer,
)
from apps.roadmaps.services import (
    create_roadmap,
    set_manual_roadmap_step_completion,
    set_roadmap_status,
    update_roadmap,
)


class RoadmapListView(APIView):
    authentication_classes = [OptionalCookieJWTAuthentication]
    permission_classes = [AllowAny]

    def get(self, request):
        roadmaps = get_published_roadmaps_data()
        return Response({"results": roadmaps})


class RoadmapDetailView(APIView):
    authentication_classes = [OptionalCookieJWTAuthentication]
    permission_classes = [AllowAny]

    def get(self, request, slug: str):
        roadmap = Roadmap.objects.filter(slug=slug, status=PublicationStatus.PUBLISHED).first()
        if not roadmap:
            raise exceptions.NotFound("Roadmap not found.")
        return Response(get_roadmap_with_user_progress(roadmap=roadmap, user=request.user))


class RoadmapProgressView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def get(self, request, roadmap_id):
        roadmap = Roadmap.objects.filter(id=roadmap_id, status=PublicationStatus.PUBLISHED).first()
        if not roadmap:
            raise exceptions.NotFound("Roadmap not found.")
        return Response(get_roadmap_with_user_progress(roadmap=roadmap, user=request.user))


class RoadmapStepProgressUpdateView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def put(self, request, step_id):
        step = (
            RoadmapStep.objects.select_related("roadmap")
            .filter(id=step_id, roadmap__status=PublicationStatus.PUBLISHED)
            .first()
        )
        if not step:
            raise exceptions.NotFound("Roadmap step not found.")
        serializer = RoadmapStepProgressUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        progress = set_manual_roadmap_step_completion(
            user=request.user,
            step=step,
            is_completed=serializer.validated_data["is_completed"],
        )
        return Response(
            {
                "step_id": str(step.id),
                "is_completed": progress.is_completed,
                "completed_at": progress.completed_at,
            },
            status=status.HTTP_200_OK,
        )


class AdminRoadmapViewSet(viewsets.ModelViewSet):
    permission_classes = [IsContentManagerOrAdmin]
    serializer_class = AdminRoadmapSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["status"]
    search_fields = ["title", "slug", "description"]
    ordering_fields = ["display_order", "title", "created_at"]
    ordering = ["display_order", "title"]
    queryset = Roadmap.objects.prefetch_related("steps").all()

    def perform_create(self, serializer):
        if serializer.validated_data.get(
            "status"
        ) == PublicationStatus.PUBLISHED and not CanPublishContent().has_permission(
            self.request, self
        ):
            serializer.validated_data["status"] = PublicationStatus.DRAFT
        serializer.instance = create_roadmap(
            data=serializer.validated_data,
            actor=self.request.user,
            request=self.request,
        )

    def perform_update(self, serializer):
        if (
            "status" in serializer.validated_data
            and serializer.validated_data["status"] != serializer.instance.status
            and not CanPublishContent().has_permission(self.request, self)
        ):
            serializer.validated_data.pop("status")
        serializer.instance = update_roadmap(
            roadmap=serializer.instance,
            data=serializer.validated_data,
            actor=self.request.user,
            request=self.request,
        )

    @action(detail=True, methods=["post"], permission_classes=[CanPublishContent])
    def publish(self, request, pk=None):
        roadmap = set_roadmap_status(
            roadmap=self.get_object(),
            new_status=PublicationStatus.PUBLISHED,
            actor=request.user,
            request=request,
        )
        return Response(AdminRoadmapSerializer(roadmap).data)

    @action(detail=True, methods=["post"], permission_classes=[CanPublishContent])
    def archive(self, request, pk=None):
        roadmap = set_roadmap_status(
            roadmap=self.get_object(),
            new_status=PublicationStatus.ARCHIVED,
            actor=request.user,
            request=request,
        )
        return Response(AdminRoadmapSerializer(roadmap).data)

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        serializer = ReorderItemsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = reorder_content_items(
            model_cls=Roadmap,
            ordered_ids=serializer.validated_data["ordered_ids"],
            actor=request.user,
            request=request,
        )
        return Response({"updated_count": updated})


class AdminRoadmapStepViewSet(viewsets.ModelViewSet):
    permission_classes = [IsContentManagerOrAdmin]
    serializer_class = AdminRoadmapStepSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ["roadmap"]
    ordering = ["display_order", "title"]
    queryset = RoadmapStep.objects.select_related("roadmap").all()

    def perform_create(self, serializer):
        serializer.save()
        invalidate_learning_catalog_caches()

    def perform_update(self, serializer):
        serializer.save()
        invalidate_learning_catalog_caches()

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        serializer = ReorderItemsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = reorder_content_items(
            model_cls=RoadmapStep,
            ordered_ids=serializer.validated_data["ordered_ids"],
            actor=request.user,
            request=request,
        )
        return Response({"updated_count": updated})
