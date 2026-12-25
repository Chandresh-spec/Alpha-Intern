"""Add is_phone_verified to UserProfile prior to removing duplicate fields from User."""

from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0004_backfill_normalized_profiles"),
    ]

    operations = [
        migrations.AddField(
            model_name="userprofile",
            name="is_phone_verified",
            field=models.BooleanField(default=False),
        ),
    ]
