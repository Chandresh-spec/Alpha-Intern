from django.contrib import admin

from apps.roadmaps.models import Roadmap, RoadmapStep, RoadmapStepProgress


class RoadmapStepInline(admin.TabularInline):
    model = RoadmapStep
    extra = 1


@admin.register(Roadmap)
class RoadmapAdmin(admin.ModelAdmin):
    list_display = ("title", "slug", "status", "estimated_duration", "display_order")
    list_filter = ("status",)
    prepopulated_fields = {"slug": ("title",)}
    inlines = [RoadmapStepInline]


@admin.register(RoadmapStepProgress)
class RoadmapStepProgressAdmin(admin.ModelAdmin):
    list_display = ("user", "step", "is_completed", "completed_at")
