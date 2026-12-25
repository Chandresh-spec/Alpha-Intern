"""Remove duplicate personal profile fields from User after verified backfill into UserProfile."""

from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0006_migrate_personal_fields_to_userprofile"),
    ]

    operations = [
        migrations.RemoveField(model_name="user", name="bio"),
        migrations.RemoveField(model_name="user", name="first_name"),
        migrations.RemoveField(model_name="user", name="full_name"),
        migrations.RemoveField(model_name="user", name="is_phone_verified"),
        migrations.RemoveField(model_name="user", name="last_name"),
        migrations.RemoveField(model_name="user", name="phone_number"),
        migrations.RemoveField(model_name="user", name="timezone"),
    ]
