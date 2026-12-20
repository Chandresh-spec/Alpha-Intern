"""Serializers for user profile and admin user management."""

from phonenumber_field.serializerfields import PhoneNumberField
from rest_framework import serializers

from apps.accounts.models import User, validate_timezone_name


class UserProfileSerializer(serializers.ModelSerializer):
    phone_number = PhoneNumberField(required=False, allow_null=True)

    class Meta:
        model = User
        fields = [
            "id",
            "full_name",
            "email",
            "phone_number",
            "is_email_verified",
            "is_phone_verified",
            "account_status",
            "role",
            "can_publish_content",
            "timezone",
            "bio",
            "target_role",
            "college",
            "graduation_year",
            "date_joined",
            "last_login",
        ]
        read_only_fields = [
            "id",
            "email",
            "is_email_verified",
            "is_phone_verified",
            "account_status",
            "role",
            "can_publish_content",
            "date_joined",
            "last_login",
        ]

    def validate_timezone(self, value: str) -> str:
        validate_timezone_name(value)
        return value


class AdminUserListSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "full_name",
            "email",
            "phone_number",
            "role",
            "can_publish_content",
            "account_status",
            "is_email_verified",
            "date_joined",
            "last_login",
            "created_at",
        ]
        read_only_fields = fields


class AdminUserStatusUpdateSerializer(serializers.Serializer):
    account_status = serializers.ChoiceField(choices=User.AccountStatus.choices)
    reason = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")


class AdminUserRoleUpdateSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=User.Role.choices)
    can_publish_content = serializers.BooleanField(required=False)
