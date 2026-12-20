"""Admin and Content Manager CRUD, publish, archive, and reorder API views."""

from django.db.models import Count, Q
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import CanPublishContent, IsContentManagerOrAdmin
from apps.audit.models import AuditLog
from apps.audit.services import record_audit_event
from apps.common.cache import invalidate_learning_catalog_caches
from apps.learning.models import LearningSheet, PublicationStatus, Resource, Subject, Topic
from apps.learning.serializers import (
    AdminLearningSheetSerializer,
    AdminResourceSerializer,
    AdminSubjectSerializer,
    AdminTopicSerializer,
    BulkStatusUpdateSerializer,
    ReorderItemsSerializer,
)
from apps.learning.services import (
    change_subject_publication,
    create_learning_sheet,
    create_resource,
    create_subject,
    create_topic,
    reorder_content_items,
    update_learning_sheet,
    update_resource,
    update_subject,
    update_topic,
)


class AdminSubjectViewSet(viewsets.ModelViewSet):
    permission_classes = [IsContentManagerOrAdmin]
    serializer_class = AdminSubjectSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["status"]
    search_fields = ["title", "slug", "description"]
    ordering_fields = ["display_order", "title", "created_at"]
    ordering = ["display_order", "title"]
    queryset = Subject.objects.all()

    def perform_create(self, serializer):
        status_val = serializer.validated_data.get("status", PublicationStatus.DRAFT)
        if status_val == PublicationStatus.PUBLISHED and not CanPublishContent().has_permission(
            self.request, self
        ):
            serializer.validated_data["status"] = PublicationStatus.DRAFT
        serializer.instance = create_subject(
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
        serializer.instance = update_subject(
            subject=serializer.instance,
            data=serializer.validated_data,
            actor=self.request.user,
            request=self.request,
        )

    @action(detail=True, methods=["post"], permission_classes=[CanPublishContent])
    def publish(self, request, pk=None):
        subject = change_subject_publication(
            subject=self.get_object(),
            new_status=PublicationStatus.PUBLISHED,
            actor=request.user,
            request=request,
        )
        return Response(AdminSubjectSerializer(subject).data)

    @action(detail=True, methods=["post"], permission_classes=[CanPublishContent])
    def unpublish(self, request, pk=None):
        subject = change_subject_publication(
            subject=self.get_object(),
            new_status=PublicationStatus.DRAFT,
            actor=request.user,
            request=request,
        )
        return Response(AdminSubjectSerializer(subject).data)

    @action(detail=True, methods=["post"], permission_classes=[CanPublishContent])
    def archive(self, request, pk=None):
        subject = change_subject_publication(
            subject=self.get_object(),
            new_status=PublicationStatus.ARCHIVED,
            actor=request.user,
            request=request,
        )
        return Response(AdminSubjectSerializer(subject).data)

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        serializer = ReorderItemsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = reorder_content_items(
            model_cls=Subject,
            ordered_ids=serializer.validated_data["ordered_ids"],
            actor=request.user,
            request=request,
        )
        return Response({"updated_count": updated})


class AdminTopicViewSet(viewsets.ModelViewSet):
    permission_classes = [IsContentManagerOrAdmin]
    serializer_class = AdminTopicSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["subject", "parent", "status"]
    search_fields = ["title", "slug", "description"]
    ordering_fields = ["display_order", "title", "created_at", "updated_at"]
    ordering = ["display_order", "title"]

    def get_queryset(self):
        return Topic.objects.select_related("subject", "parent").annotate(
            problem_count=Count(
                "learning_sheets__resources",
                filter=Q(learning_sheets__resources__resource_type=Resource.ResourceType.PROBLEM),
                distinct=True,
            ),
            video_count=Count(
                "learning_sheets__resources",
                filter=Q(learning_sheets__resources__resource_type=Resource.ResourceType.VIDEO),
                distinct=True,
            ),
            notes_count=Count(
                "learning_sheets__resources",
                filter=Q(
                    learning_sheets__resources__resource_type__in=[
                        Resource.ResourceType.NOTES,
                        Resource.ResourceType.PDF,
                        Resource.ResourceType.DOCUMENTATION,
                    ]
                ),
                distinct=True,
            ),
            total_resources=Count("learning_sheets__resources", distinct=True),
        )

    def perform_create(self, serializer):
        if serializer.validated_data.get(
            "status"
        ) == PublicationStatus.PUBLISHED and not CanPublishContent().has_permission(
            self.request, self
        ):
            serializer.validated_data["status"] = PublicationStatus.DRAFT
        serializer.instance = create_topic(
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
        serializer.instance = update_topic(
            topic=serializer.instance,
            data=serializer.validated_data,
            actor=self.request.user,
            request=self.request,
        )

    @action(detail=True, methods=["post"], permission_classes=[CanPublishContent])
    def publish(self, request, pk=None):
        topic = update_topic(
            topic=self.get_object(),
            data={"status": PublicationStatus.PUBLISHED},
            actor=request.user,
            request=request,
        )
        return Response(AdminTopicSerializer(topic).data)

    @action(detail=True, methods=["post"], permission_classes=[CanPublishContent])
    def unpublish(self, request, pk=None):
        topic = update_topic(
            topic=self.get_object(),
            data={"status": PublicationStatus.DRAFT},
            actor=request.user,
            request=request,
        )
        return Response(AdminTopicSerializer(topic).data)

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        serializer = ReorderItemsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = reorder_content_items(
            model_cls=Topic,
            ordered_ids=serializer.validated_data["ordered_ids"],
            actor=request.user,
            request=request,
        )
        return Response({"updated_count": updated})

    @action(
        detail=False,
        methods=["post"],
        url_path="bulk-status",
        permission_classes=[CanPublishContent],
    )
    def bulk_status(self, request):
        serializer = BulkStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ids = serializer.validated_data["ids"]
        new_status = serializer.validated_data["status"]
        updated = Topic.objects.filter(id__in=ids).update(status=new_status)
        record_audit_event(
            action="TOPIC_UPDATED",
            event_category=AuditLog.EventCategory.ADMIN,
            actor=request.user,
            request=request,
            target_object_type="Topic",
            metadata={"bulk_ids": [str(i) for i in ids], "status": new_status},
        )
        invalidate_learning_catalog_caches()
        return Response({"updated_count": updated})

    @action(detail=False, methods=["get"])
    def overview(self, request):
        subject_id = request.query_params.get("subject")
        topic_qs = Topic.objects.all()
        res_qs = Resource.objects.all()
        if subject_id:
            topic_qs = topic_qs.filter(subject_id=subject_id)
            res_qs = res_qs.filter(learning_sheet__topic__subject_id=subject_id)
        return Response(
            {
                "total_topics": topic_qs.count(),
                "total_resources": res_qs.count(),
                "published_topics": topic_qs.filter(status=PublicationStatus.PUBLISHED).count(),
                "draft_topics": topic_qs.filter(status=PublicationStatus.DRAFT).count(),
            }
        )


class AdminLearningSheetViewSet(viewsets.ModelViewSet):
    permission_classes = [IsContentManagerOrAdmin]
    serializer_class = AdminLearningSheetSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["topic", "topic__subject", "status"]
    search_fields = ["title", "description"]
    ordering_fields = ["display_order", "title", "created_at"]
    ordering = ["display_order", "title"]
    queryset = LearningSheet.objects.select_related("topic", "topic__subject").all()

    def perform_create(self, serializer):
        if serializer.validated_data.get(
            "status"
        ) == PublicationStatus.PUBLISHED and not CanPublishContent().has_permission(
            self.request, self
        ):
            serializer.validated_data["status"] = PublicationStatus.DRAFT
        serializer.instance = create_learning_sheet(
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
        serializer.instance = update_learning_sheet(
            sheet=serializer.instance,
            data=serializer.validated_data,
            actor=self.request.user,
            request=self.request,
        )

    @action(detail=True, methods=["post"], permission_classes=[CanPublishContent])
    def publish(self, request, pk=None):
        sheet = update_learning_sheet(
            sheet=self.get_object(),
            data={"status": PublicationStatus.PUBLISHED},
            actor=request.user,
            request=request,
        )
        return Response(AdminLearningSheetSerializer(sheet).data)

    @action(detail=True, methods=["post"], permission_classes=[CanPublishContent])
    def unpublish(self, request, pk=None):
        sheet = update_learning_sheet(
            sheet=self.get_object(),
            data={"status": PublicationStatus.DRAFT},
            actor=request.user,
            request=request,
        )
        return Response(AdminLearningSheetSerializer(sheet).data)

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        serializer = ReorderItemsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = reorder_content_items(
            model_cls=LearningSheet,
            ordered_ids=serializer.validated_data["ordered_ids"],
            actor=request.user,
            request=request,
        )
        return Response({"updated_count": updated})


class AdminResourceViewSet(viewsets.ModelViewSet):
    permission_classes = [IsContentManagerOrAdmin]
    serializer_class = AdminResourceSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["learning_sheet", "resource_type", "difficulty", "status", "is_required"]
    search_fields = ["title", "description", "external_url"]
    ordering_fields = ["display_order", "title", "created_at"]
    ordering = ["display_order", "title"]
    queryset = Resource.objects.select_related("learning_sheet", "learning_sheet__topic").all()

    def perform_create(self, serializer):
        if serializer.validated_data.get(
            "status"
        ) == PublicationStatus.PUBLISHED and not CanPublishContent().has_permission(
            self.request, self
        ):
            serializer.validated_data["status"] = PublicationStatus.DRAFT
        serializer.instance = create_resource(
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
        serializer.instance = update_resource(
            resource=serializer.instance,
            data=serializer.validated_data,
            actor=self.request.user,
            request=self.request,
        )

    def destroy(self, request, *args, **kwargs):
        # Soft archive to preserve student progress history
        resource = update_resource(
            resource=self.get_object(),
            data={"status": PublicationStatus.ARCHIVED},
            actor=request.user,
            request=request,
        )
        return Response(AdminResourceSerializer(resource).data, status=status.HTTP_200_OK)

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        serializer = ReorderItemsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = reorder_content_items(
            model_cls=Resource,
            ordered_ids=serializer.validated_data["ordered_ids"],
            actor=request.user,
            request=request,
        )
        return Response({"updated_count": updated})

    @action(
        detail=False,
        methods=["post"],
        url_path="bulk-status",
        permission_classes=[CanPublishContent],
    )
    def bulk_status(self, request):
        serializer = BulkStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ids = serializer.validated_data["ids"]
        new_status = serializer.validated_data["status"]
        updated = Resource.objects.filter(id__in=ids).update(status=new_status)
        record_audit_event(
            action="RESOURCE_UPDATED",
            event_category=AuditLog.EventCategory.ADMIN,
            actor=request.user,
            request=request,
            target_object_type="Resource",
            metadata={"bulk_ids": [str(i) for i in ids], "status": new_status},
        )
        invalidate_learning_catalog_caches()
        return Response({"updated_count": updated})
