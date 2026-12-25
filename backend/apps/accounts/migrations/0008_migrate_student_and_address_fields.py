"""Reversible data migration ensuring academic and address fields exist in StudentProfile and UserAddress."""

from django.db import migrations


def copy_student_and_address_fields(apps, schema_editor):
    User = apps.get_model("accounts", "User")
    StudentProfile = apps.get_model("accounts", "StudentProfile")
    UserAddress = apps.get_model("accounts", "UserAddress")

    for user in User.objects.all().iterator(chunk_size=500):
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
            sp, created = StudentProfile.objects.get_or_create(
                user_id=user.id,
                defaults={
                    "target_role": user.target_role or "",
                    "college": user.college or "",
                    "current_education": user.current_education or "",
                    "degree_branch": user.degree_branch or "",
                    "graduation_year": user.graduation_year,
                },
            )
            if not created:
                update_fields: list[str] = []
                if not sp.target_role and user.target_role:
                    sp.target_role = user.target_role
                    update_fields.append("target_role")
                if not sp.college and user.college:
                    sp.college = user.college
                    update_fields.append("college")
                if not sp.current_education and user.current_education:
                    sp.current_education = user.current_education
                    update_fields.append("current_education")
                if not sp.degree_branch and user.degree_branch:
                    sp.degree_branch = user.degree_branch
                    update_fields.append("degree_branch")
                if sp.graduation_year is None and user.graduation_year is not None:
                    sp.graduation_year = user.graduation_year
                    update_fields.append("graduation_year")
                if update_fields:
                    update_fields.append("updated_at")
                    sp.save(update_fields=update_fields)

        has_address_data = any([user.address, user.city, user.state, user.pincode])
        if has_address_data:
            addr, created = UserAddress.objects.get_or_create(
                user_id=user.id,
                defaults={
                    "address": user.address or "",
                    "city": user.city or "",
                    "state": user.state or "",
                    "pincode": user.pincode or "",
                },
            )
            if not created:
                update_fields = []
                if not addr.address and user.address:
                    addr.address = user.address
                    update_fields.append("address")
                if not addr.city and user.city:
                    addr.city = user.city
                    update_fields.append("city")
                if not addr.state and user.state:
                    addr.state = user.state
                    update_fields.append("state")
                if not addr.pincode and user.pincode:
                    addr.pincode = user.pincode
                    update_fields.append("pincode")
                if update_fields:
                    update_fields.append("updated_at")
                    addr.save(update_fields=update_fields)


def restore_student_and_address_fields(apps, schema_editor):
    StudentProfile = apps.get_model("accounts", "StudentProfile")
    UserAddress = apps.get_model("accounts", "UserAddress")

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


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0007_remove_duplicate_user_profile_fields"),
    ]

    operations = [
        migrations.RunPython(
            copy_student_and_address_fields,
            reverse_code=restore_student_and_address_fields,
        ),
    ]
