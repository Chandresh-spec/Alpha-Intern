"""Remove duplicate student and address fields from User to match normalized schema."""

from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0008_migrate_student_and_address_fields"),
    ]

    operations = [
        migrations.RemoveField(model_name="user", name="address"),
        migrations.RemoveField(model_name="user", name="city"),
        migrations.RemoveField(model_name="user", name="college"),
        migrations.RemoveField(model_name="user", name="current_education"),
        migrations.RemoveField(model_name="user", name="degree_branch"),
        migrations.RemoveField(model_name="user", name="graduation_year"),
        migrations.RemoveField(model_name="user", name="pincode"),
        migrations.RemoveField(model_name="user", name="state"),
        migrations.RemoveField(model_name="user", name="target_role"),
    ]
