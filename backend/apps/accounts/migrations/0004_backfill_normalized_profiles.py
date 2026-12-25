"""Reversible data migration backfilling UserProfile, StudentProfile, UserAddress, and Django Groups."""

from django.db import migrations

ROLE_GROUP_MAP = {
    "STUDENT": "Student",
    "CONTENT_MANAGER": "Content Manager",
    "ADMIN": "Admin",
    "SUPER_ADMIN": "Super Admin",
}


def backfill_normalized_profiles(apps, schema_editor):
    User = apps.get_model("accounts", "User")
    UserProfile = apps.get_model("accounts", "UserProfile")
    StudentProfile = apps.get_model("accounts", "StudentProfile")
    UserAddress = apps.get_model("accounts", "UserAddress")
    Group = apps.get_model("auth", "Group")

    groups = {}
    for group_name in ROLE_GROUP_MAP.values():
        group, _ = Group.objects.get_or_create(name=group_name)
        groups[group_name] = group

    for user in User.objects.all().iterator(chunk_size=500):
        first_name = (user.first_name or "").strip()
        last_name = (user.last_name or "").strip()
        if not first_name and not last_name and user.full_name:
            parts = user.full_name.strip().split(" ", 1)
            first_name = parts[0][:75]
            last_name = parts[1][:75] if len(parts) > 1 else ""

        UserProfile.objects.update_or_create(
            user_id=user.id,
            defaults={
                "first_name": first_name,
                "last_name": last_name,
                "phone_number": user.phone_number,
                "timezone": user.timezone or "Asia/Kolkata",
                "bio": user.bio or "",
            },
        )

        has_student_data = any(
            [
                user.target_role,
                user.college,
                user.current_education,
                user.degree_branch,
                user.graduation_year is not None,
            ]
        )
        if user.role == "STUDENT" or has_student_data:
            StudentProfile.objects.update_or_create(
                user_id=user.id,
                defaults={
                    "target_role": user.target_role or "",
                    "college": user.college or "",
                    "current_education": user.current_education or "",
                    "degree_branch": user.degree_branch or "",
                    "graduation_year": user.graduation_year,
                },
            )

        has_address_data = any([user.address, user.city, user.state, user.pincode])
        if has_address_data:
            UserAddress.objects.update_or_create(
                user_id=user.id,
                defaults={
                    "address": user.address or "",
                    "city": user.city or "",
                    "state": user.state or "",
                    "pincode": user.pincode or "",
                },
            )

        group_name = ROLE_GROUP_MAP.get(user.role)
        if group_name and group_name in groups:
            user.groups.add(groups[group_name])


def reverse_backfill_normalized_profiles(apps, schema_editor):
    """Restore normalized profile data back onto legacy User columns before reversal."""
    User = apps.get_model("accounts", "User")
    UserProfile = apps.get_model("accounts", "UserProfile")
    StudentProfile = apps.get_model("accounts", "StudentProfile")
    UserAddress = apps.get_model("accounts", "UserAddress")

    for profile in UserProfile.objects.select_related("user").iterator(chunk_size=500):
        user = profile.user
        user.first_name = profile.first_name
        user.last_name = profile.last_name
        user.phone_number = profile.phone_number
        user.timezone = profile.timezone
        user.bio = profile.bio
        user.save(
            update_fields=[
                "first_name",
                "last_name",
                "phone_number",
                "timezone",
                "bio",
                "updated_at",
            ]
        )

    for sp in StudentProfile.objects.select_related("user").iterator(chunk_size=500):
        user = sp.user
        user.target_role = sp.target_role
        user.college = sp.college
        user.current_education = sp.current_education
        user.degree_branch = sp.degree_branch
        user.graduation_year = sp.graduation_year
        user.save(
            update_fields=[
                "target_role",
                "college",
                "current_education",
                "degree_branch",
                "graduation_year",
                "updated_at",
            ]
        )

    for addr in UserAddress.objects.select_related("user").iterator(chunk_size=500):
        user = addr.user
        user.address = addr.address
        user.city = addr.city
        user.state = addr.state
        user.pincode = addr.pincode
        user.save(update_fields=["address", "city", "state", "pincode", "updated_at"])

    # Avoid unused variable lint warnings
    _ = User


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0003_useraddress_userprofile_studentprofile"),
        ("auth", "0012_alter_user_first_name_max_length"),
    ]

    operations = [
        migrations.RunPython(
            backfill_normalized_profiles,
            reverse_code=reverse_backfill_normalized_profiles,
        ),
    ]
