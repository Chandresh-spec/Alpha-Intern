"""Role-based and object-level DRF permission classes."""

from rest_framework.permissions import BasePermission

from apps.accounts.models import User


class IsVerifiedActiveUser(BasePermission):
    """Ensure authenticated user is active and email verified."""

    message = "Your account must be active and email-verified."

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.account_status == User.AccountStatus.ACTIVE
            and user.is_active
            and user.is_email_verified
        )


class IsContentManagerOrAdmin(BasePermission):
    """Allow Content Managers, Admins, and Super Admins to manage learning catalog."""

    message = "Content manager or administrator access required."

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(user and user.is_authenticated and user.can_login and user.is_content_editor)


class CanPublishContent(BasePermission):
    """Allow publishing/unpublishing only for Admins or Content Managers with publishing permission."""

    message = "You do not have permission to publish or unpublish content."

    def has_permission(self, request, view) -> bool:
        user = request.user
        if not (user and user.is_authenticated and user.can_login):
            return False
        if user.is_platform_admin:
            return True
        if user.role == User.Role.CONTENT_MANAGER:
            return bool(user.can_publish_content or user.has_perm("learning.can_publish_content"))
        return False


class IsPlatformAdmin(BasePermission):
    """Restrict access to Platform Admins and Super Admins (excludes Content Managers)."""

    message = "Administrator access required."

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(user and user.is_authenticated and user.can_login and user.is_platform_admin)


class IsSuperAdmin(BasePermission):
    """Restrict access strictly to Super Admins."""

    message = "Super Administrator access required."

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.can_login
            and (user.role == User.Role.SUPER_ADMIN or user.is_superuser)
        )


class IsOwnerOrAdmin(BasePermission):
    """Object-level permission preventing IDOR on user-owned resources."""

    def has_object_permission(self, request, view, obj) -> bool:
        user = request.user
        if not (user and user.is_authenticated):
            return False
        if user.is_platform_admin:
            return True
        owner_id = getattr(obj, "user_id", None) or getattr(obj, "id", None)
        return str(owner_id) == str(user.id)
