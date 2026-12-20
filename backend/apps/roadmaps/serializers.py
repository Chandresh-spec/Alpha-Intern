from rest_framework import serializers

from apps.roadmaps.models import Roadmap, RoadmapStep


class RoadmapStepProgressUpdateSerializer(serializers.Serializer):
    is_completed = serializers.BooleanField()


class AdminRoadmapStepSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoadmapStep
        fields = [
            "id",
            "roadmap",
            "title",
            "description",
            "display_order",
            "linked_subject",
            "linked_topic",
            "linked_learning_sheet",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate(self, attrs):
        linked = [
            attrs.get("linked_subject")
            if "linked_subject" in attrs
            else getattr(self.instance, "linked_subject", None),
            attrs.get("linked_topic")
            if "linked_topic" in attrs
            else getattr(self.instance, "linked_topic", None),
            attrs.get("linked_learning_sheet")
            if "linked_learning_sheet" in attrs
            else getattr(self.instance, "linked_learning_sheet", None),
        ]
        if sum(1 for item in linked if item is not None) > 1:
            raise serializers.ValidationError(
                "A roadmap step can link to at most one learning target."
            )
        return attrs


class AdminRoadmapSerializer(serializers.ModelSerializer):
    steps = AdminRoadmapStepSerializer(many=True, read_only=True)

    class Meta:
        model = Roadmap
        fields = [
            "id",
            "title",
            "slug",
            "description",
            "thumbnail_url",
            "estimated_duration",
            "status",
            "display_order",
            "steps",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "steps", "created_at", "updated_at"]
