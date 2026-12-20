"""Serializers for student learning views and admin content management."""

from rest_framework import serializers

from apps.common.validators import extract_youtube_video_id
from apps.learning.models import LearningSheet, PublicationStatus, Resource, Subject, Topic


class ResourceSerializer(serializers.ModelSerializer):
    youtube_video_id = serializers.SerializerMethodField()
    is_completed = serializers.SerializerMethodField()
    last_accessed_at = serializers.SerializerMethodField()

    class Meta:
        model = Resource
        fields = [
            "id",
            "learning_sheet",
            "title",
            "description",
            "resource_type",
            "external_url",
            "youtube_video_id",
            "difficulty",
            "estimated_duration_minutes",
            "display_order",
            "is_required",
            "ownership_classification",
            "is_completed",
            "last_accessed_at",
        ]

    def get_youtube_video_id(self, obj: Resource) -> str | None:
        if obj.resource_type == Resource.ResourceType.VIDEO:
            return extract_youtube_video_id(obj.external_url)
        return None

    def get_is_completed(self, obj: Resource) -> bool:
        progress_map = self.context.get("progress_map", {})
        rec = progress_map.get(str(obj.id))
        return bool(rec and rec.is_completed)

    def get_last_accessed_at(self, obj: Resource):
        progress_map = self.context.get("progress_map", {})
        rec = progress_map.get(str(obj.id))
        return rec.last_accessed_at if rec else None


class LearningSheetListSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningSheet
        fields = ["id", "topic", "title", "description", "display_order", "status"]


class LearningSheetDetailSerializer(serializers.ModelSerializer):
    resources = serializers.SerializerMethodField()
    topic_title = serializers.CharField(source="topic.title", read_only=True)
    parent_topic_title = serializers.CharField(
        source="topic.parent.title", read_only=True, default=None
    )
    subject_id = serializers.UUIDField(source="topic.subject.id", read_only=True)
    subject_title = serializers.CharField(source="topic.subject.title", read_only=True)
    subject_slug = serializers.CharField(source="topic.subject.slug", read_only=True)
    completion_percentage = serializers.SerializerMethodField()
    completed_required_count = serializers.SerializerMethodField()
    total_required_count = serializers.SerializerMethodField()

    class Meta:
        model = LearningSheet
        fields = [
            "id",
            "title",
            "description",
            "display_order",
            "topic",
            "topic_title",
            "parent_topic_title",
            "subject_id",
            "subject_title",
            "subject_slug",
            "completion_percentage",
            "completed_required_count",
            "total_required_count",
            "resources",
        ]

    def _published_resources(self, obj: LearningSheet):
        return [r for r in obj.resources.all() if r.status == PublicationStatus.PUBLISHED]

    def get_resources(self, obj: LearningSheet):
        resources = self._published_resources(obj)
        return ResourceSerializer(resources, many=True, context=self.context).data

    def get_total_required_count(self, obj: LearningSheet) -> int:
        return sum(1 for r in self._published_resources(obj) if r.is_required)

    def get_completed_required_count(self, obj: LearningSheet) -> int:
        progress_map = self.context.get("progress_map", {})
        return sum(
            1
            for r in self._published_resources(obj)
            if r.is_required and (rec := progress_map.get(str(r.id))) and rec.is_completed
        )

    def get_completion_percentage(self, obj: LearningSheet) -> float:
        total = self.get_total_required_count(obj)
        if total == 0:
            return 0.0
        completed = self.get_completed_required_count(obj)
        return round((completed / total) * 100, 2)


class TopicSerializer(serializers.ModelSerializer):
    learning_sheets = serializers.SerializerMethodField()
    completion_percentage = serializers.SerializerMethodField()

    class Meta:
        model = Topic
        fields = [
            "id",
            "subject",
            "parent",
            "title",
            "slug",
            "description",
            "display_order",
            "learning_sheets",
            "completion_percentage",
        ]

    def get_learning_sheets(self, obj: Topic):
        sheets = [s for s in obj.learning_sheets.all() if s.status == PublicationStatus.PUBLISHED]
        return LearningSheetListSerializer(sheets, many=True).data

    def get_completion_percentage(self, obj: Topic) -> float:
        topic_progress = self.context.get("topic_progress_map", {})
        return topic_progress.get(str(obj.id), 0.0)


class SubjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subject
        fields = [
            "id",
            "title",
            "slug",
            "description",
            "icon",
            "thumbnail_url",
            "display_order",
            "published_at",
        ]


# --- Admin Content Management Serializers ---


class AdminSubjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subject
        fields = [
            "id",
            "title",
            "slug",
            "description",
            "icon",
            "thumbnail_url",
            "display_order",
            "status",
            "published_at",
            "archived_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "published_at", "archived_at", "created_at", "updated_at"]


class AdminTopicSerializer(serializers.ModelSerializer):
    subject_title = serializers.CharField(source="subject.title", read_only=True)
    problem_count = serializers.IntegerField(read_only=True, default=0)
    video_count = serializers.IntegerField(read_only=True, default=0)
    notes_count = serializers.IntegerField(read_only=True, default=0)
    total_resources = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Topic
        fields = [
            "id",
            "subject",
            "subject_title",
            "parent",
            "title",
            "slug",
            "description",
            "display_order",
            "status",
            "problem_count",
            "video_count",
            "notes_count",
            "total_resources",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "problem_count",
            "video_count",
            "notes_count",
            "total_resources",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        subject = attrs.get("subject") or getattr(self.instance, "subject", None)
        parent = (
            attrs.get("parent") if "parent" in attrs else getattr(self.instance, "parent", None)
        )
        if parent:
            if self.instance and parent.id == self.instance.id:
                raise serializers.ValidationError({"parent": "A topic cannot be its own parent."})
            if subject and parent.subject_id != subject.id:
                raise serializers.ValidationError(
                    {"parent": "Parent topic must belong to the same subject."}
                )
        return attrs


class AdminLearningSheetSerializer(serializers.ModelSerializer):
    topic_title = serializers.CharField(source="topic.title", read_only=True)

    class Meta:
        model = LearningSheet
        fields = [
            "id",
            "topic",
            "topic_title",
            "title",
            "description",
            "display_order",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class AdminResourceSerializer(serializers.ModelSerializer):
    sheet_title = serializers.CharField(source="learning_sheet.title", read_only=True)

    class Meta:
        model = Resource
        fields = [
            "id",
            "learning_sheet",
            "sheet_title",
            "title",
            "description",
            "resource_type",
            "external_url",
            "difficulty",
            "estimated_duration_minutes",
            "display_order",
            "status",
            "is_required",
            "ownership_classification",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class ReorderItemsSerializer(serializers.Serializer):
    ordered_ids = serializers.ListField(
        child=serializers.UUIDField(),
        allow_empty=False,
        max_length=500,
    )


class BulkStatusUpdateSerializer(serializers.Serializer):
    ids = serializers.ListField(
        child=serializers.UUIDField(),
        allow_empty=False,
        max_length=200,
    )
    status = serializers.ChoiceField(choices=PublicationStatus.choices)
