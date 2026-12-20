from django.contrib import admin

from apps.progress.models import DailyActivity, LearningActivity, ResourceProgress


@admin.register(ResourceProgress)
class ResourceProgressAdmin(admin.ModelAdmin):
    list_display = ("user", "resource", "is_completed", "first_completed_at", "last_accessed_at")
    list_filter = ("is_completed",)
    search_fields = ("user__email", "resource__title")


@admin.register(DailyActivity)
class DailyActivityAdmin(admin.ModelAdmin):
    list_display = ("user", "activity_date", "completed_resource_count", "activity_count")
    search_fields = ("user__email",)


@admin.register(LearningActivity)
class LearningActivityAdmin(admin.ModelAdmin):
    list_display = ("user", "activity_type", "resource", "activity_date", "event_timestamp")
    list_filter = ("activity_type",)
