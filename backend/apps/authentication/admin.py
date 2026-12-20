from django.contrib import admin

from apps.authentication.models import RotatedRefreshToken, UserSession


@admin.register(UserSession)
class UserSessionAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "device_info",
        "ip_address",
        "last_active_at",
        "expires_at",
        "revoked_at",
    )
    list_filter = ("revoked_at", "device_info")
    search_fields = ("user__email", "ip_address", "id")
    readonly_fields = (
        "id",
        "user",
        "refresh_token_jti",
        "refresh_token_hash",
        "token_family_id",
        "created_at",
        "updated_at",
    )


@admin.register(RotatedRefreshToken)
class RotatedRefreshTokenAdmin(admin.ModelAdmin):
    list_display = ("jti", "session", "token_family_id", "expires_at", "created_at")
    readonly_fields = ("id", "jti", "session", "token_family_id", "expires_at", "created_at")
