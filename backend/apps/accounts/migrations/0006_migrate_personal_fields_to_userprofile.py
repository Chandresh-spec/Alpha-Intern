"""Reversible data migration ensuring all User personal fields exist in UserProfile without overwriting."""

from django.db import migrations


def copy_user_personal_fields_to_profile(apps, schema_editor):
    User = apps.get_model("accounts", "User")
    UserProfile = apps.get_model("accounts", "UserProfile")

    for user in User.objects.all().iterator(chunk_size=500):
        raw_first = (user.first_name or "").strip()
        raw_last = (user.last_name or "").strip()
        if not raw_first and not raw_last and user.full_name:
            parts = user.full_name.strip().split(" ", 1)
            raw_first = parts[0][:75]
            raw_last = parts[1][:75] if len(parts) > 1 else ""

        profile, created = UserProfile.objects.get_or_create(
            user_id=user.id,
            defaults={
                "first_name": raw_first,
                "last_name": raw_last,
                "phone_number": user.phone_number,
                "is_phone_verified": bool(user.is_phone_verified),
                "timezone": user.timezone or "Asia/Kolkata",
                "bio": user.bio or "",
            },
        )
        if not created:
            update_fields: list[str] = []
            if not profile.first_name and raw_first:
                profile.first_name = raw_first
                update_fields.append("first_name")
            if not profile.last_name and raw_last:
                profile.last_name = raw_last
                update_fields.append("last_name")
            if not profile.phone_number and user.phone_number:
                profile.phone_number = user.phone_number
                update_fields.append("phone_number")
            if user.is_phone_verified and not profile.is_phone_verified:
                profile.is_phone_verified = True
                update_fields.append("is_phone_verified")
            if not profile.timezone and user.timezone:
                profile.timezone = user.timezone
                update_fields.append("timezone")
            if not profile.bio and user.bio:
                profile.bio = user.bio
                update_fields.append("bio")
            if update_fields:
                update_fields.append("updated_at")
                profile.save(update_fields=update_fields)


def restore_user_personal_fields_from_profile(apps, schema_editor):
    UserProfile = apps.get_model("accounts", "UserProfile")

    for profile in UserProfile.objects.select_related("user").iterator(chunk_size=500):
        user = profile.user
        full_name = f"{profile.first_name} {profile.last_name}".strip()
        user.first_name = profile.first_name
        user.last_name = profile.last_name
        user.full_name = full_name or user.full_name
        user.phone_number = profile.phone_number
        user.is_phone_verified = profile.is_phone_verified
        user.timezone = profile.timezone or "Asia/Kolkata"
        user.bio = profile.bio or ""
        user.save(
            update_fields=[
                "first_name",
                "last_name",
                "full_name",
                "phone_number",
                "is_phone_verified",
                "timezone",
                "bio",
                "updated_at",
            ]
        )


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0005_userprofile_is_phone_verified"),
    ]

    operations = [
        migrations.RunPython(
            copy_user_personal_fields_to_profile,
            reverse_code=restore_user_personal_fields_from_profile,
        ),
    ]
