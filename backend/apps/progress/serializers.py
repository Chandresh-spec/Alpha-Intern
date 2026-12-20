from rest_framework import serializers

from apps.progress.models import DailyPlanTask, ResourceBookmark


class ResourceProgressUpdateSerializer(serializers.Serializer):
    is_completed = serializers.BooleanField()


class DailyPlanTaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyPlanTask
        fields = ["id", "title", "is_completed", "task_date", "display_order"]
        read_only_fields = ["id", "task_date", "display_order"]


class ResourceBookmarkSerializer(serializers.ModelSerializer):
    resource_title = serializers.CharField(source="resource.title", read_only=True)
    resource_type = serializers.CharField(source="resource.resource_type", read_only=True)
    external_url = serializers.URLField(source="resource.external_url", read_only=True)
    learning_sheet_id = serializers.UUIDField(source="resource.learning_sheet_id", read_only=True)
    topic_title = serializers.CharField(
        source="resource.learning_sheet.topic.title", read_only=True
    )
    subject_title = serializers.CharField(
        source="resource.learning_sheet.topic.subject.title", read_only=True
    )
    subject_slug = serializers.CharField(
        source="resource.learning_sheet.topic.subject.slug", read_only=True
    )

    class Meta:
        model = ResourceBookmark
        fields = [
            "id",
            "resource",
            "resource_title",
            "resource_type",
            "external_url",
            "learning_sheet_id",
            "topic_title",
            "subject_title",
            "subject_slug",
            "created_at",
        ]
        read_only_fields = fields
