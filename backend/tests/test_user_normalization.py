"""Tests for normalized UserProfile, StudentProfile, UserAddress, RBAC groups, and query optimization."""

import re

import pytest
from django.contrib.auth.models import Group
from django.core import mail

from apps.accounts.models import StudentProfile, User, UserAddress, UserProfile
from apps.accounts.services import ensure_role_groups_and_permissions, sync_user_role_group


def _extract_otp() -> str:
    assert len(mail.outbox) > 0
    match = re.search(r"\b(\d{6})\b", mail.outbox[-1].body)
    assert match is not None
    return match.group(1)


@pytest.mark.django_db
def test_registration_creates_normalized_profiles_and_profile_update_syncs(api_client):
    res_send = api_client.post(
        "/api/v1/auth/register/send-otp/",
        {"email": "norm.student@example.com"},
        format="json",
    )
    assert res_send.status_code == 200
    otp = _extract_otp()

    res_verify = api_client.post(
        "/api/v1/auth/register/verify-otp/",
        {"email": "norm.student@example.com", "otp": otp},
        format="json",
    )
    assert res_verify.status_code == 200
    token = res_verify.json()["verification_token"]

    res_complete = api_client.post(
        "/api/v1/auth/register/complete/",
        {
            "email": "norm.student@example.com",
            "verification_token": token,
            "first_name": "Priya",
            "last_name": "Nair",
            "phone_number": "9876543210",
            "college": "NITK Surathkal",
            "current_education": "B.Tech / B.E.",
            "degree_branch": "CSE",
            "graduation_year": 2027,
            "target_role": "Backend Engineer",
            "address": "Block 5",
            "city": "Mangaluru",
            "state": "Karnataka",
            "pincode": "575025",
            "password": "StrongPassword123!",
        },
        format="json",
    )
    assert res_complete.status_code == 201

    user = User.objects.select_related("profile", "student_profile", "address_info").get(
        email="norm.student@example.com"
    )
    assert user.profile.first_name == "Priya"
    assert user.profile.last_name == "Nair"
    assert user.profile.full_name == "Priya Nair"
    assert str(user.profile.phone_number) == "+919876543210"
    assert user.student_profile.college == "NITK Surathkal"
    assert user.student_profile.degree_branch == "CSE"
    assert user.student_profile.graduation_year == 2027
    assert user.address_info.city == "Mangaluru"
    assert user.address_info.pincode == "575025"
    assert user.groups.filter(name="Student").exists()
    assert user.profile.is_phone_verified is False

    # Verify all duplicate personal, student, and address fields are removed from User model
    user_field_names = {f.name for f in User._meta.get_fields()}
    for removed in (
        "full_name",
        "first_name",
        "last_name",
        "phone_number",
        "is_phone_verified",
        "timezone",
        "bio",
        "target_role",
        "college",
        "current_education",
        "degree_branch",
        "graduation_year",
        "address",
        "city",
        "state",
        "pincode",
    ):
        assert removed not in user_field_names

    # PATCH /users/me/ updates normalized models without duplicates
    patch_res = api_client.patch(
        "/api/v1/users/me/",
        {
            "first_name": "Priya",
            "last_name": "Menon",
            "bio": "Preparing for SDE roles",
            "college": "IISc Bangalore",
            "city": "Bengaluru",
        },
        format="json",
    )
    assert patch_res.status_code == 200
    body = patch_res.json()
    assert body["first_name"] == "Priya"
    assert body["last_name"] == "Menon"
    assert body["full_name"] == "Priya Menon"
    assert body["bio"] == "Preparing for SDE roles"
    assert body["college"] == "IISc Bangalore"
    assert body["city"] == "Bengaluru"

    assert UserProfile.objects.filter(user=user).count() == 1
    assert StudentProfile.objects.filter(user=user).count() == 1
    assert UserAddress.objects.filter(user=user).count() == 1


@pytest.mark.django_db
def test_rbac_groups_and_permissions_separation(make_user):
    groups = ensure_role_groups_and_permissions()
    assert set(groups.keys()) == {"Student", "Content Manager", "Admin", "Super Admin"}

    cm_group = Group.objects.get(name="Content Manager")
    admin_group = Group.objects.get(name="Admin")
    student_group = Group.objects.get(name="Student")

    assert student_group.permissions.filter(codename="view_subject").exists()
    assert not student_group.permissions.filter(codename="add_subject").exists()
    assert cm_group.permissions.filter(codename="add_subject").exists()
    assert cm_group.permissions.filter(codename="change_topic").exists()
    assert not cm_group.permissions.filter(codename="can_publish_content").exists()
    assert admin_group.permissions.filter(codename="can_publish_content").exists()

    cm_user = make_user(email="rbac_cm@example.com", role=User.Role.CONTENT_MANAGER)
    sync_user_role_group(cm_user)
    assert cm_user.groups.filter(name="Content Manager").exists()
    assert not cm_user.has_perm("learning.can_publish_content")


@pytest.mark.django_db
def test_admin_user_list_avoids_n_plus_one(api_client, make_user, django_assert_max_num_queries):
    admin = make_user(email="nplus1admin@example.com", role=User.Role.ADMIN)
    for idx in range(5):
        student = make_user(email=f"stud{idx}@example.com", role=User.Role.STUDENT)
        UserProfile.objects.create(user=student, first_name=f"First{idx}", last_name="Last")
        StudentProfile.objects.create(user=student, college="Test College", graduation_year=2027)
        UserAddress.objects.create(user=student, city="Mangaluru", state="Karnataka")

    api_client.force_authenticate(user=admin)
    # Expect constant bounded queries: count + paginated select_related list (+ auth/session overhead)
    with django_assert_max_num_queries(6):
        res = api_client.get("/api/v1/admin/users/")
    assert res.status_code == 200
    assert res.json()["count"] >= 6


@pytest.mark.django_db
def test_login_works_without_user_profile_row(api_client, make_user):
    user = make_user(email="noprofile@example.com", password="StrongPassword123!")
    assert not UserProfile.objects.filter(user=user).exists()

    login_res = api_client.post(
        "/api/v1/auth/login/",
        {"email": "noprofile@example.com", "password": "StrongPassword123!"},
        format="json",
    )
    assert login_res.status_code == 200
    assert login_res.json()["user"]["email"] == "noprofile@example.com"
    assert login_res.json()["user"]["full_name"] == ""
    assert login_res.json()["user"]["is_phone_verified"] is False
    assert "alpha_access" in login_res.cookies
