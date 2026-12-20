from django.contrib import admin

from apps.learning.models import LearningSheet, Resource, Subject, Topic


@admin.register(Subject)
class SubjectAdmin(admin.ModelAdmin):
    list_display = ("title", "slug", "status", "display_order", "published_at")
    list_filter = ("status",)
    search_fields = ("title", "slug")
    prepopulated_fields = {"slug": ("title",)}
    ordering = ("display_order", "title")


@admin.register(Topic)
class TopicAdmin(admin.ModelAdmin):
    list_display = ("title", "subject", "parent", "status", "display_order")
    list_filter = ("subject", "status")
    search_fields = ("title", "slug")
    ordering = ("subject", "display_order")


@admin.register(LearningSheet)
class LearningSheetAdmin(admin.ModelAdmin):
    list_display = ("title", "topic", "status", "display_order")
    list_filter = ("status", "topic__subject")
    search_fields = ("title",)


@admin.register(Resource)
class ResourceAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "learning_sheet",
        "resource_type",
        "difficulty",
        "status",
        "is_required",
        "display_order",
    )
    list_filter = ("resource_type", "difficulty", "status", "is_required")
    search_fields = ("title", "external_url")
