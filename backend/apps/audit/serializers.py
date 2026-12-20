"""Read-only serializers for authorized audit log viewing."""

from rest_framework import serializers

from apps.audit.models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.EmailField(source="actor.email", read_only=True, default=None)
    actor_name = serializers.CharField(source="actor.full_name", read_only=True, default=None)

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
