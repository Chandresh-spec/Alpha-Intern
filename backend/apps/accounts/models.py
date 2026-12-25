"""Custom User model and role definitions for Alpha Intern."""

import uuid
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.core.exceptions import ObjectDoesNotExist, ValidationError
from django.db import models
from django.utils import timezone as dj_timezone
from phonenumber_field.modelfields import PhoneNumberField


def validate_timezone_name(value: str) -> None:
    try:
        ZoneInfo(value)
    except ZoneInfoNotFoundError as exc:
        raise ValidationError(f"Invalid IANA timezone: {value}") from exc


class UserManager(BaseUserManager):
    """Custom manager using normalized email as the unique login identifier."""

    @classmethod
    def normalize_email_address(cls, email: str) -> str:
        if not email:
            return ""
        return cls.normalize_email(email).strip().lower()

    def create_user(self, email: str, password: str | None = None, **extra_fields):
        if not email:
            raise ValueError("Email address is required.")
        normalized_email = self.normalize_email_address(email)
        extra_fields.setdefault("role", User.Role.STUDENT)
        extra_fields.setdefault("account_status", User.AccountStatus.ACTIVE)
        user = self.model(email=normalized_email, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(
        self,
        email: str,
        password: str | None = None,
        **extra_fields,
    ):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_email_verified", True)
        extra_fields.setdefault("role", User.Role.SUPER_ADMIN)
        extra_fields.setdefault("account_status", User.AccountStatus.ACTIVE)
        extra_fields.setdefault("can_publish_content", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")
        return self.create_user(email=email, password=password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """Custom Alpha Intern user model with UUID PK and RBAC roles."""

    class Role(models.TextChoices):
        STUDENT = "STUDENT", "Student"
        CONTENT_MANAGER = "CONTENT_MANAGER", "Content Manager"
        ADMIN = "ADMIN", "Admin"
        SUPER_ADMIN = "SUPER_ADMIN", "Super Admin"

    class AccountStatus(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        INACTIVE = "INACTIVE", "Inactive"
        DEACTIVATED = "DEACTIVATED", "Deactivated"
        SUSPENDED = "SUSPENDED", "Suspended"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, max_length=255)
    is_email_verified = models.BooleanField(default=False)
    account_status = models.CharField(
        max_length=20,
        choices=AccountStatus.choices,
        default=AccountStatus.ACTIVE,
        db_index=True,
    )
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.STUDENT,
        db_index=True,
    )
    can_publish_content = models.BooleanField(
        default=False,
        help_text="Grants content managers permission to publish/unpublish learning content.",
    )

    is_staff = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    date_joined = models.DateTimeField(default=dj_timezone.now)
    last_login = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS: list[str] = []

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["role", "account_status"]),
            models.Index(fields=["is_email_verified", "account_status"]),
        ]

    @property
    def can_login(self) -> bool:
        return (
            self.is_active
            and self.account_status == self.AccountStatus.ACTIVE
            and self.is_email_verified
        )

    @property
    def is_platform_admin(self) -> bool:
        return self.role in {self.Role.ADMIN, self.Role.SUPER_ADMIN} or self.is_superuser

    @property
    def is_content_editor(self) -> bool:
        return (
            self.role
            in {
                self.Role.CONTENT_MANAGER,
                self.Role.ADMIN,
                self.Role.SUPER_ADMIN,
            }
            or self.is_superuser
        )

    def get_display_name(self) -> str:
        try:
            name = self.profile.full_name
            if name:
                return name
        except ObjectDoesNotExist:
            pass
        return self.email

    def save(self, *args, **kwargs):
        self.email = UserManager.normalize_email_address(self.email)
        self.is_active = self.account_status == self.AccountStatus.ACTIVE
        if self.role == self.Role.SUPER_ADMIN:
            self.is_staff = True
            self.is_superuser = True
            self.can_publish_content = True
        elif self.role == self.Role.ADMIN:
            self.is_staff = True
            self.can_publish_content = True
        return super().save(*args, **kwargs)

    def __str__(self) -> str:
        return self.email


class UserProfile(models.Model):
    """Normalized personal profile details separated from authentication credentials."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="profile",
    )
    first_name = models.CharField(max_length=75, blank=True)
    last_name = models.CharField(max_length=75, blank=True)
    phone_number = PhoneNumberField(blank=True, null=True)
    is_phone_verified = models.BooleanField(default=False)
    timezone = models.CharField(
        max_length=64,
        default="Asia/Kolkata",
        validators=[validate_timezone_name],
    )
    bio = models.TextField(blank=True, max_length=500)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "User Profile"
        verbose_name_plural = "User Profiles"

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}".strip()

    def __str__(self) -> str:
        return f"Profile<{self.user.email}>"


class StudentProfile(models.Model):
    """Normalized student-specific academic and placement preparation details."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="student_profile",
    )
    target_role = models.CharField(max_length=120, blank=True)
    college = models.CharField(max_length=150, blank=True)
    current_education = models.CharField(max_length=120, blank=True)
    degree_branch = models.CharField(max_length=120, blank=True)
    graduation_year = models.PositiveSmallIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Student Profile"
        verbose_name_plural = "Student Profiles"
        indexes = [
            models.Index(fields=["graduation_year"]),
        ]

    def __str__(self) -> str:
        return f"StudentProfile<{self.user.email}>"


class UserAddress(models.Model):
    """Normalized address details separated from core User and academic records."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="address_info",
    )
    address = models.CharField(max_length=255, blank=True)
    city = models.CharField(max_length=80, blank=True)
    state = models.CharField(max_length=80, blank=True)
    pincode = models.CharField(max_length=20, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "User Address"
        verbose_name_plural = "User Addresses"

    def __str__(self) -> str:
        return f"Address<{self.user.email}>"
