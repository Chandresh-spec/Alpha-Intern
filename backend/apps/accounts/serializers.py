"""Serializers for user profile, student profile, address, and admin user management."""

from django.core.exceptions import ObjectDoesNotExist
from phonenumber_field.serializerfields import PhoneNumberField
from rest_framework import serializers

from apps.accounts.models import (
    StudentProfile,
    User,
    UserAddress,
    UserProfile,
    validate_timezone_name,
)


def _get_related(instance, attr: str):
    try:
        return getattr(instance, attr)
    except ObjectDoesNotExist:
        return None


class UserPersonalProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)

    class Meta:
        model = UserProfile
        fields = [
            "id",
            "first_name",
            "last_name",
            "full_name",
            "phone_number",
            "is_phone_verified",
            "timezone",
            "bio",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "full_name", "is_phone_verified", "created_at", "updated_at"]


class StudentProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentProfile
        fields = [
            "id",
            "target_role",
            "college",
            "current_education",
            "degree_branch",
            "graduation_year",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class UserAddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserAddress
        fields = [
            "id",
            "address",
            "city",
            "state",
            "pincode",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class UserProfileSerializer(serializers.ModelSerializer):
    """Backward-compatible flat profile serializer backed solely by normalized 1:1 tables."""

    full_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    first_name = serializers.CharField(max_length=75, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=75, required=False, allow_blank=True)
    phone_number = PhoneNumberField(required=False, allow_null=True)
    is_phone_verified = serializers.BooleanField(read_only=True, default=False)
    timezone = serializers.CharField(max_length=64, required=False, default="Asia/Kolkata")
    bio = serializers.CharField(max_length=500, required=False, allow_blank=True)
    target_role = serializers.CharField(max_length=120, required=False, allow_blank=True)
    college = serializers.CharField(max_length=150, required=False, allow_blank=True)
    current_education = serializers.CharField(max_length=120, required=False, allow_blank=True)
    degree_branch = serializers.CharField(max_length=120, required=False, allow_blank=True)
    graduation_year = serializers.IntegerField(
        min_value=2000, max_value=2040, required=False, allow_null=True
    )
    address = serializers.CharField(max_length=255, required=False, allow_blank=True)
    city = serializers.CharField(max_length=80, required=False, allow_blank=True)
    state = serializers.CharField(max_length=80, required=False, allow_blank=True)
    pincode = serializers.CharField(max_length=20, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = [
            "id",
            "full_name",
            "first_name",
            "last_name",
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
            "current_education",
            "degree_branch",
            "graduation_year",
            "address",
            "city",
            "state",
            "pincode",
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

    def to_representation(self, instance):
        data = super().to_representation(instance)
        profile = _get_related(instance, "profile")
        if profile is not None:
            data["first_name"] = profile.first_name
            data["last_name"] = profile.last_name
            data["full_name"] = profile.full_name
            data["phone_number"] = str(profile.phone_number) if profile.phone_number else None
            data["is_phone_verified"] = bool(profile.is_phone_verified)
            data["timezone"] = profile.timezone
            data["bio"] = profile.bio
        else:
            data["first_name"] = ""
            data["last_name"] = ""
            data["full_name"] = ""
            data["phone_number"] = None
            data["is_phone_verified"] = False
            data["timezone"] = "Asia/Kolkata"
            data["bio"] = ""

        student_profile = _get_related(instance, "student_profile")
        if student_profile is not None:
            data["target_role"] = student_profile.target_role
            data["college"] = student_profile.college
            data["current_education"] = student_profile.current_education
            data["degree_branch"] = student_profile.degree_branch
            data["graduation_year"] = student_profile.graduation_year
        else:
            data["target_role"] = ""
            data["college"] = ""
            data["current_education"] = ""
            data["degree_branch"] = ""
            data["graduation_year"] = None

        addr = _get_related(instance, "address_info")
        if addr is not None:
            data["address"] = addr.address
            data["city"] = addr.city
            data["state"] = addr.state
            data["pincode"] = addr.pincode
        else:
            data["address"] = ""
            data["city"] = ""
            data["state"] = ""
            data["pincode"] = ""

        return data

    def validate_timezone(self, value: str) -> str:
        validate_timezone_name(value)
        return value

    def update(self, instance, validated_data):
        from apps.accounts.services import update_user_profile

        return update_user_profile(instance, validated_data)


class AdminUserListSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    phone_number = serializers.SerializerMethodField()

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

    def get_full_name(self, obj: User) -> str:
        profile = _get_related(obj, "profile")
        return profile.full_name if profile is not None else ""

    def get_phone_number(self, obj: User) -> str | None:
        profile = _get_related(obj, "profile")
        if profile is not None and profile.phone_number:
            return str(profile.phone_number)
        return None


class AdminUserStatusUpdateSerializer(serializers.Serializer):
    account_status = serializers.ChoiceField(choices=User.AccountStatus.choices)
    reason = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")


class AdminUserRoleUpdateSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=User.Role.choices)
    can_publish_content = serializers.BooleanField(required=False)
