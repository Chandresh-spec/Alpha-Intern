from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from apps.accounts.models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = (
        "email",
        "full_name",
        "role",
        "account_status",
        "is_email_verified",
        "can_publish_content",
        "is_staff",
        "created_at",
    )
    list_filter = ("role", "account_status", "is_email_verified", "is_staff")
    search_fields = ("email", "full_name")
    ordering = ("-created_at",)
    readonly_fields = ("id", "date_joined", "last_login", "created_at", "updated_at")

    fieldsets = (
        (None, {"fields": ("id", "email", "password")}),
        (
            "Personal Info",
            {
                "fields": (
                    "full_name",
                    "phone_number",
                    "timezone",
                    "bio",
                    "college",
                    "graduation_year",
                    "target_role",
                )
            },
        ),
        (
            "Verification & Status",
            {"fields": ("is_email_verified", "is_phone_verified", "account_status", "is_active")},
        ),
        (
            "Permissions & Role",
            {
                "fields": (
                    "role",
                    "can_publish_content",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                )
            },
        ),
        ("Important Dates", {"fields": ("last_login", "date_joined", "created_at", "updated_at")}),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": (
                    "email",
                    "full_name",
                    "password1",
                    "password2",
                    "role",
                    "is_email_verified",
                ),
            },
        ),
    )
