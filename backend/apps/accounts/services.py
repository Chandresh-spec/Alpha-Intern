"""Business services for account profile and admin user governance."""

from django.contrib.auth.models import Group
from django.db import transaction

from apps.accounts.models import User
from apps.audit.models import AuditLog
from apps.audit.services import record_audit_event


def sync_user_role_group(user: User) -> None:
    """Synchronize user's role with Django Groups for admin/permission introspection."""
    role_group_map = {
        User.Role.STUDENT: "Student",
        User.Role.CONTENT_MANAGER: "Content Manager",
        User.Role.ADMIN: "Admin",
        User.Role.SUPER_ADMIN: "Super Admin",
    }
    group_name = role_group_map.get(user.role)
    if not group_name:
        return
    group, _ = Group.objects.get_or_create(name=group_name)
    user.groups.set([group])


@transaction.atomic
def update_user_profile(user: User, validated_data: dict) -> User:
    for field, value in validated_data.items():
        setattr(user, field, value)
    user.save()
    return user


@transaction.atomic
def deactivate_own_account(user: User, request=None) -> User:
    from apps.authentication.services import revoke_all_user_sessions

    prev = {"account_status": user.account_status}
    user.account_status = User.AccountStatus.DEACTIVATED
    user.save(update_fields=["account_status", "is_active", "updated_at"])
    revoke_all_user_sessions(user=user, reason="ACCOUNT_DEACTIVATED", request=request)
    record_audit_event(
        action="ACCOUNT_DEACTIVATED",
        event_category=AuditLog.EventCategory.SECURITY,
        outcome=AuditLog.Outcome.SUCCESS,
        actor=user,
        request=request,
        target_object_type="User",
        target_object_id=user.id,
        previous_values=prev,
        updated_values={"account_status": user.account_status},
    )
    return user


@transaction.atomic
def admin_update_user_status(
    *,
    admin_user: User,
    target_user: User,
    new_status: str,
    reason: str = "",
    request=None,
) -> User:
    from apps.authentication.services import revoke_all_user_sessions

    if target_user.id == admin_user.id and new_status != User.AccountStatus.ACTIVE:
        raise ValueError(
            "Administrators cannot deactivate their own active account from admin controls."
        )

    if target_user.role == User.Role.SUPER_ADMIN and admin_user.role != User.Role.SUPER_ADMIN:
        raise PermissionError("Only a Super Admin can modify another Super Admin account.")

    prev = {"account_status": target_user.account_status}
    target_user.account_status = new_status
    target_user.save(update_fields=["account_status", "is_active", "updated_at"])

    if new_status != User.AccountStatus.ACTIVE:
        revoke_all_user_sessions(
            user=target_user,
            reason=f"ADMIN_STATUS_{new_status}",
            request=request,
        )

    record_audit_event(
        action="USER_STATUS_CHANGED",
        event_category=AuditLog.EventCategory.ADMIN,
        outcome=AuditLog.Outcome.SUCCESS,
        actor=admin_user,
        request=request,
        target_object_type="User",
        target_object_id=target_user.id,
        previous_values=prev,
        updated_values={"account_status": new_status},
        metadata={"reason": reason} if reason else {},
    )
    return target_user


@transaction.atomic
def admin_update_user_role(
    *,
    admin_user: User,
    target_user: User,
    new_role: str,
    can_publish_content: bool | None = None,
    request=None,
) -> User:
    if admin_user.role != User.Role.SUPER_ADMIN and not admin_user.is_superuser:
        if new_role in {User.Role.ADMIN, User.Role.SUPER_ADMIN} or target_user.role in {
            User.Role.ADMIN,
            User.Role.SUPER_ADMIN,
        }:
            raise PermissionError("Only Super Admins can assign or modify Admin/Super Admin roles.")

    prev = {
        "role": target_user.role,
        "can_publish_content": target_user.can_publish_content,
    }
    target_user.role = new_role
    if can_publish_content is not None:
        target_user.can_publish_content = can_publish_content
    if new_role == User.Role.STUDENT:
        target_user.is_staff = False
        target_user.is_superuser = False
        target_user.can_publish_content = False
    elif new_role == User.Role.CONTENT_MANAGER:
        target_user.is_staff = False
        target_user.is_superuser = False

    target_user.save()
    sync_user_role_group(target_user)

    record_audit_event(
        action="USER_ROLE_CHANGED",
        event_category=AuditLog.EventCategory.ADMIN,
        outcome=AuditLog.Outcome.SUCCESS,
        actor=admin_user,
        request=request,
        target_object_type="User",
        target_object_id=target_user.id,
        previous_values=prev,
        updated_values={
            "role": target_user.role,
            "can_publish_content": target_user.can_publish_content,
        },
    )
    return target_user
