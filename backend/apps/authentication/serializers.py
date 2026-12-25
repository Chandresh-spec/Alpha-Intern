"""Serializers for authentication, OTP verification, password reset, and sessions."""

import re

from django.contrib.auth.password_validation import validate_password
from phonenumber_field.serializerfields import PhoneNumberField
from rest_framework import serializers

from apps.accounts.models import validate_timezone_name
from apps.authentication.models import UserSession


def _normalize_phone_input(raw_value):
    if raw_value is None:
        return None
    cleaned = re.sub(r"[\s\-()]", "", str(raw_value).strip())
    if not cleaned:
        return None
    if re.fullmatch(r"[6-9]\d{9}", cleaned):
        return f"+91{cleaned}"
    return cleaned


class RegisterSendOTPSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)


class RegisterVerifyOTPSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)
    otp = serializers.RegexField(regex=r"^\d{6}$", help_text="6-digit numeric OTP")


class RegisterCompleteSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)
    verification_token = serializers.CharField(max_length=255)
    first_name = serializers.CharField(min_length=1, max_length=75)
    last_name = serializers.CharField(min_length=1, max_length=75)
    phone_number = PhoneNumberField(required=False, allow_null=True, allow_blank=True)
    college = serializers.CharField(min_length=2, max_length=150)
    current_education = serializers.CharField(min_length=2, max_length=120)
    degree_branch = serializers.CharField(
        required=False, allow_blank=True, max_length=120, default=""
    )
    graduation_year = serializers.IntegerField(
        min_value=2000, max_value=2040, required=False, allow_null=True, default=None
    )
    target_role = serializers.CharField(
        required=False, allow_blank=True, max_length=120, default=""
    )
    address = serializers.CharField(min_length=3, max_length=255)
    city = serializers.CharField(min_length=2, max_length=80)
    state = serializers.CharField(min_length=2, max_length=80)
    pincode = serializers.CharField(required=False, allow_blank=True, max_length=20, default="")
    timezone = serializers.CharField(required=False, max_length=64, default="Asia/Kolkata")
    password = serializers.CharField(write_only=True, min_length=8, max_length=128)

    def to_internal_value(self, data):
        if isinstance(data, dict):
            mutable = dict(data)
            if "phone_number" in mutable:
                mutable["phone_number"] = _normalize_phone_input(mutable.get("phone_number"))
            if mutable.get("graduation_year") in ("", None):
                mutable["graduation_year"] = None
            data = mutable
        return super().to_internal_value(data)

    def validate_timezone(self, value: str) -> str:
        validate_timezone_name(value)
        return value

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150, min_length=2)
    email = serializers.EmailField(max_length=255)
    phone_number = PhoneNumberField(required=False, allow_null=True, allow_blank=True)
    password = serializers.CharField(write_only=True, min_length=8, max_length=128)

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value


class VerifyEmailSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)
    otp = serializers.RegexField(regex=r"^\d{6}$", help_text="6-digit numeric OTP")


class ResendOTPSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)


class LoginSendOTPSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)


class LoginVerifyOTPSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)
    otp = serializers.RegexField(regex=r"^\d{6}$", help_text="6-digit numeric OTP")


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)
    password = serializers.CharField(write_only=True, max_length=128)


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)


class ResetPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)
    otp = serializers.RegexField(regex=r"^\d{6}$")
    new_password = serializers.CharField(write_only=True, min_length=8, max_length=128)

    def validate_new_password(self, value: str) -> str:
        validate_password(value)
        return value


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True, max_length=128)
    new_password = serializers.CharField(write_only=True, min_length=8, max_length=128)

    def validate_new_password(self, value: str) -> str:
        validate_password(value)
        return value


class UserSessionSerializer(serializers.ModelSerializer):
    is_current = serializers.SerializerMethodField()

    class Meta:
        model = UserSession
        fields = [
            "id",
            "device_info",
            "user_agent",
            "ip_address",
            "last_active_at",
            "expires_at",
            "created_at",
            "is_current",
        ]
        read_only_fields = fields

    def get_is_current(self, obj: UserSession) -> bool:
        current_sid = self.context.get("current_session_id")
        return bool(current_sid and str(obj.id) == str(current_sid))
