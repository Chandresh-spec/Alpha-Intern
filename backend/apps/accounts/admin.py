from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from apps.accounts.models import StudentProfile, User, UserAddress, UserProfile


class UserProfileInline(admin.StackedInline):
    model = UserProfile
    can_delete = False
    extra = 0


class StudentProfileInline(admin.StackedInline):
    model = StudentProfile
    can_delete = False
    extra = 0


class UserAddressInline(admin.StackedInline):
    model = UserAddress
    can_delete = False
    extra = 0


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    inlines = (UserProfileInline, StudentProfileInline, UserAddressInline)
    list_display = (
        "email",
        "display_name",
        "role",
        "account_status",
        "is_email_verified",
        "can_publish_content",
        "is_staff",
        "created_at",
    )
    list_filter = ("role", "account_status", "is_email_verified", "is_staff")
    search_fields = (
        "email",
        "profile__first_name",
        "profile__last_name",
        "student_profile__college",
    )
    ordering = ("-created_at",)
    readonly_fields = ("id", "date_joined", "last_login", "created_at", "updated_at")

    @admin.display(description="Full name")
    def display_name(self, obj: User) -> str:
        return obj.get_display_name()

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related("profile", "student_profile", "address_info")
        )

    fieldsets = (
        (None, {"fields": ("id", "email", "password")}),
        (
            "Verification & Status",
            {"fields": ("is_email_verified", "account_status", "is_active")},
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
                    "password1",
                    "password2",
                    "role",
                    "is_email_verified",
                ),
            },
        ),
    )


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "first_name",
        "last_name",
        "phone_number",
        "is_phone_verified",
        "timezone",
        "updated_at",
    )
    list_filter = ("is_phone_verified",)
    search_fields = ("user__email", "first_name", "last_name")
    list_select_related = ("user",)


@admin.register(StudentProfile)
class StudentProfileAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "college",
        "current_education",
        "degree_branch",
        "graduation_year",
        "target_role",
    )
    list_filter = ("current_education", "graduation_year")
    search_fields = ("user__email", "college", "degree_branch", "target_role")
    list_select_related = ("user",)


@admin.register(UserAddress)
class UserAddressAdmin(admin.ModelAdmin):
    list_display = ("user", "city", "state", "pincode", "updated_at")
    list_filter = ("state",)
    search_fields = ("user__email", "city", "state", "pincode")
    list_select_related = ("user",)
