"""Read-only serializers for authorized audit log viewing."""

from rest_framework import serializers

from apps.audit.models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.EmailField(source="actor.email", read_only=True, default=None)
    actor_name = serializers.SerializerMethodField()

    class Meta:
        model = AuditLog
        fields = [
            "id",
            "actor",
            "actor_email",
            "actor_name",
            "action",
            "event_category",
            "target_object_type",
            "target_object_id",
            "outcome",
            "request_id",
            "session_id",
            "ip_address",
            "user_agent",
            "previous_values",
            "updated_values",
            "metadata",
            "created_at",
        ]
        read_only_fields = fields

    def get_actor_name(self, obj: AuditLog) -> str | None:
        if obj.actor is None:
            return None
        return obj.actor.get_display_name()
