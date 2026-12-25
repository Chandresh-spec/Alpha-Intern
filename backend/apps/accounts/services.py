"""Business services for account profile and admin user governance."""

from django.contrib.auth.models import Group, Permission
from django.db import transaction

from apps.accounts.models import StudentProfile, User, UserAddress, UserProfile
from apps.audit.models import AuditLog
from apps.audit.services import record_audit_event

ROLE_GROUP_MAP = {
    User.Role.STUDENT: "Student",
    User.Role.CONTENT_MANAGER: "Content Manager",
    User.Role.ADMIN: "Admin",
    User.Role.SUPER_ADMIN: "Super Admin",
}

PROFILE_FIELDS = ("first_name", "last_name", "phone_number", "timezone", "bio")
STUDENT_PROFILE_FIELDS = (
    "target_role",
    "college",
    "current_education",
    "degree_branch",
    "graduation_year",
)
ADDRESS_FIELDS = ("address", "city", "state", "pincode")

_STUDENT_PERMS = [
    ("learning", "view_subject"),
    ("learning", "view_topic"),
    ("learning", "view_learningsheet"),
    ("learning", "view_resource"),
    ("roadmaps", "view_roadmap"),
    ("roadmaps", "view_roadmapstep"),
]

_CONTENT_EDITOR_PERMS = _STUDENT_PERMS + [
    ("learning", "add_subject"),
    ("learning", "change_subject"),
    ("learning", "add_topic"),
    ("learning", "change_topic"),
    ("learning", "add_learningsheet"),
    ("learning", "change_learningsheet"),
    ("learning", "add_resource"),
    ("learning", "change_resource"),
    ("roadmaps", "add_roadmap"),
    ("roadmaps", "change_roadmap"),
    ("roadmaps", "add_roadmapstep"),
    ("roadmaps", "change_roadmapstep"),
]

_ADMIN_EXTRA_PERMS = [
    ("learning", "can_publish_content"),
    ("learning", "delete_subject"),
    ("learning", "delete_topic"),
    ("learning", "delete_learningsheet"),
    ("learning", "delete_resource"),
    ("roadmaps", "delete_roadmap"),
    ("roadmaps", "delete_roadmapstep"),
    ("accounts", "view_user"),
    ("accounts", "change_user"),
    ("accounts", "view_userprofile"),
    ("accounts", "change_userprofile"),
    ("accounts", "view_studentprofile"),
    ("accounts", "change_studentprofile"),
    ("accounts", "view_useraddress"),
    ("accounts", "change_useraddress"),
]


def _resolve_permissions(specs: list[tuple[str, str]]) -> list[Permission]:
    perms: list[Permission] = []
    for app_label, codename in specs:
        perm = Permission.objects.filter(
            content_type__app_label=app_label,
            codename=codename,
        ).first()
        if perm:
            perms.append(perm)
    return perms


def ensure_role_groups_and_permissions() -> dict[str, Group]:
    """Idempotently create RBAC Django Groups and attach baseline permissions."""
    groups: dict[str, Group] = {}
    for group_name in ROLE_GROUP_MAP.values():
        group, _ = Group.objects.get_or_create(name=group_name)
        groups[group_name] = group

    student_perms = _resolve_permissions(_STUDENT_PERMS)
    if student_perms:
        groups["Student"].permissions.set(student_perms)

    cm_perms = _resolve_permissions(_CONTENT_EDITOR_PERMS)
    if cm_perms:
        groups["Content Manager"].permissions.set(cm_perms)

    admin_perms = _resolve_permissions(_CONTENT_EDITOR_PERMS + _ADMIN_EXTRA_PERMS)
    if admin_perms:
        groups["Admin"].permissions.set(admin_perms)

    all_perms = list(Permission.objects.all())
    if all_perms:
        groups["Super Admin"].permissions.set(all_perms)

    return groups


def sync_user_role_group(user: User) -> None:
    """Synchronize user's role with Django Groups for admin/permission introspection."""
    group_name = ROLE_GROUP_MAP.get(user.role)
    if not group_name:
        return
    group, created = Group.objects.get_or_create(name=group_name)
    if created or not group.permissions.exists():
        ensure_role_groups_and_permissions()
    user.groups.set([group])


def sync_user_related_profiles(
    user: User,
    *,
    profile_data: dict | None = None,
    student_data: dict | None = None,
    address_data: dict | None = None,
) -> None:
    """Create or update normalized 1:1 profile rows without duplicates."""
    if profile_data is not None:
        UserProfile.objects.update_or_create(user=user, defaults=profile_data)
    if student_data is not None:
        StudentProfile.objects.update_or_create(user=user, defaults=student_data)
    if address_data is not None:
        UserAddress.objects.update_or_create(user=user, defaults=address_data)


@transaction.atomic
def update_user_profile(user: User, validated_data: dict) -> User:
    profile_data: dict = {}
    student_data: dict = {}
    address_data: dict = {}

    for field, value in validated_data.items():
        if field == "full_name":
            if "first_name" not in validated_data and "last_name" not in validated_data:
                parts = str(value).strip().split(" ", 1) if value else ["", ""]
                profile_data["first_name"] = parts[0][:75]
                profile_data["last_name"] = parts[1][:75] if len(parts) > 1 else ""
        elif field in PROFILE_FIELDS:
            profile_data[field] = value
        elif field in STUDENT_PROFILE_FIELDS:
            student_data[field] = value
        elif field in ADDRESS_FIELDS:
            address_data[field] = value

    if profile_data:
        UserProfile.objects.update_or_create(user=user, defaults=profile_data)
    if student_data:
        StudentProfile.objects.update_or_create(user=user, defaults=student_data)
    if address_data:
        UserAddress.objects.update_or_create(user=user, defaults=address_data)

    return User.objects.select_related("profile", "student_profile", "address_info").get(pk=user.pk)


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
