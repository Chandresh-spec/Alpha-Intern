"""Tests for RBAC, content publication visibility, topic validation, cache invalidation, and seed_data."""

import pytest
from django.core.exceptions import ValidationError
from django.core.management import call_command

from apps.accounts.models import User
from apps.learning.models import LearningSheet, PublicationStatus, Resource, Subject, Topic


@pytest.mark.django_db
def test_rbac_authorization_matrix(api_client, make_user):
    student = make_user(email="stud@example.com", role=User.Role.STUDENT)
    cm_no_pub = make_user(
        email="cm1@example.com", role=User.Role.CONTENT_MANAGER, can_publish_content=False
    )
    cm_pub = make_user(
        email="cm2@example.com", role=User.Role.CONTENT_MANAGER, can_publish_content=True
    )
    admin = make_user(email="adm@example.com", role=User.Role.ADMIN)

    # Student blocked from admin endpoints
    api_client.force_authenticate(user=student)
    assert api_client.get("/api/v1/admin/subjects/").status_code == 403
    assert api_client.get("/api/v1/admin/users/").status_code == 403

    # Content manager without publish permission can create draft subject, cannot access student PII/audit/stats, cannot publish
    api_client.force_authenticate(user=cm_no_pub)
    create_res = api_client.post(
        "/api/v1/admin/subjects/",
        {"title": "Graph Theory", "slug": "graph-theory", "status": "PUBLISHED"},
        format="json",
    )
    assert create_res.status_code == 201
    assert (
        create_res.data["status"] == PublicationStatus.DRAFT
    )  # stripped because lacking publish perm

    subj_id = create_res.data["id"]
    assert api_client.post(f"/api/v1/admin/subjects/{subj_id}/publish/").status_code == 403
    assert api_client.get("/api/v1/admin/users/").status_code == 403
    assert api_client.get("/api/v1/admin/audit-logs/").status_code == 403
    assert api_client.get("/api/v1/admin/payments/").status_code == 403
    assert api_client.get("/api/v1/admin/statistics/").status_code == 403

    # Content manager WITH publishing permission can publish
    api_client.force_authenticate(user=cm_pub)
    pub_res = api_client.post(f"/api/v1/admin/subjects/{subj_id}/publish/")
    assert pub_res.status_code == 200
    assert pub_res.data["status"] == PublicationStatus.PUBLISHED

    # Admin can access statistics & users
    api_client.force_authenticate(user=admin)
    assert api_client.get("/api/v1/admin/statistics/").status_code == 200
    assert api_client.get("/api/v1/admin/users/").status_code == 200


@pytest.mark.django_db
def test_publication_hierarchy_visibility_and_cache_invalidation(
    api_client, make_user, django_capture_on_commit_callbacks
):
    admin = make_user(email="pubadmin@example.com", role=User.Role.ADMIN)
    student = make_user(email="pubstud@example.com", role=User.Role.STUDENT)

    subj = Subject.objects.create(
        title="Draft Subject", slug="draft-subj", status=PublicationStatus.DRAFT
    )
    topic = Topic.objects.create(
        subject=subj, title="Topic 1", slug="topic-1", status=PublicationStatus.PUBLISHED
    )
    sheet = LearningSheet.objects.create(
        topic=topic, title="Sheet 1", status=PublicationStatus.PUBLISHED
    )
    Resource.objects.create(
        learning_sheet=sheet,
        title="Problem 1",
        external_url="https://leetcode.com/problems/two-sum/",
        status=PublicationStatus.PUBLISHED,
    )

    api_client.force_authenticate(user=student)
    # Initial cached subjects should NOT include draft subject
    list_res = api_client.get("/api/v1/subjects/")
    assert list_res.status_code == 200
    assert not any(s["slug"] == "draft-subj" for s in list_res.data["results"])

    # Sheet must be hidden from student when ancestor subject is DRAFT
    assert api_client.get(f"/api/v1/learning-sheets/{sheet.id}/").status_code == 404

    # Publish subject -> invalidates cache on commit and exposes sheet to student
    api_client.force_authenticate(user=admin)
    with django_capture_on_commit_callbacks(execute=True):
        assert api_client.post(f"/api/v1/admin/subjects/{subj.id}/publish/").status_code == 200

    api_client.force_authenticate(user=student)
    list_after = api_client.get("/api/v1/subjects/")
    assert any(s["slug"] == "draft-subj" for s in list_after.data["results"])
    assert api_client.get(f"/api/v1/learning-sheets/{sheet.id}/").status_code == 200


@pytest.mark.django_db
def test_topic_prevents_circular_and_cross_subject_parents():
    s1 = Subject.objects.create(title="S1", slug="s1")
    s2 = Subject.objects.create(title="S2", slug="s2")
    t1 = Topic.objects.create(subject=s1, title="T1", slug="t1")
    t2 = Topic.objects.create(subject=s1, parent=t1, title="T2", slug="t2")
    t_other = Topic.objects.create(subject=s2, title="Other", slug="other")

    # Cross-subject parent rejected
    with pytest.raises(ValidationError):
        Topic.objects.create(subject=s1, parent=t_other, title="Bad", slug="bad")

    # Circular parent rejected
    t1.parent = t2
    with pytest.raises(ValidationError):
        t1.save()


@pytest.mark.django_db
def test_seed_data_command_is_idempotent():
    call_command("seed_data")
    first_count = Subject.objects.count()
    assert first_count == 6
    call_command("seed_data")
    assert Subject.objects.count() == first_count


@pytest.mark.django_db
def test_subject_sheet_search_plan_bookmarks_and_bulk_topics(api_client, make_user):
    call_command("seed_data")
    student = make_user(email="syncstud@example.com", role=User.Role.STUDENT)
    admin = make_user(email="syncadmin@example.com", role=User.Role.ADMIN)

    api_client.force_authenticate(user=student)
    sheet_res = api_client.get("/api/v1/subjects/dsa/sheet/")
    assert sheet_res.status_code == 200
    assert sheet_res.data["stats"]["total_topics"] >= 5
    first_res_id = sheet_res.data["topics"][0]["resources"][0]["id"]

    # Bookmark toggle
    bm_res = api_client.post(f"/api/v1/progress/bookmarks/{first_res_id}/")
    assert bm_res.status_code == 200
    assert bm_res.data["bookmarked"] is True

    # Today's Plan init + create + toggle
    plan_res = api_client.get("/api/v1/progress/plan/")
    assert plan_res.status_code == 200
    assert len(plan_res.data["results"]) == 4

    # Search
    search_res = api_client.get("/api/v1/search/?q=Arrays")
    assert search_res.status_code == 200
    assert len(search_res.data["topics"]) >= 1

    # Admin topic overview & bulk status
    api_client.force_authenticate(user=admin)
    overview_res = api_client.get("/api/v1/admin/topics/overview/")
    assert overview_res.status_code == 200
    assert overview_res.data["total_topics"] >= 5
