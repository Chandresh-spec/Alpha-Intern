from django.contrib import admin

from apps.common.models import OutboxEvent


@admin.register(OutboxEvent)
class OutboxEventAdmin(admin.ModelAdmin):
    list_display = ("event_type", "status", "attempts", "created_at", "processed_at")
    list_filter = ("status", "event_type")
    readonly_fields = ("id", "created_at", "updated_at", "processed_at")
