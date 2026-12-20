"""Tests for progress tracking, concurrency safety, heatmap anti-inflation, dashboard, and roadmaps."""

from concurrent.futures import ThreadPoolExecutor

import pytest
from django.core.exceptions import ValidationError
from freezegun import freeze_time

from apps.learning.models import LearningSheet, PublicationStatus, Resource, Subject, Topic
from apps.progress.models import DailyActivity, ResourceProgress
from apps.progress.services import set_resource_completion
from apps.roadmaps.models import Roadmap, RoadmapStep


@pytest.fixture
def sample_sheet(db):
    subj = Subject.objects.create(title="DSA", slug="dsa-test", status=PublicationStatus.PUBLISHED)
    topic = Topic.objects.create(
        subject=subj, title="Arrays", slug="arrays", status=PublicationStatus.PUBLISHED
    )
    sheet = LearningSheet.objects.create(
        topic=topic, title="Arrays Sheet", status=PublicationStatus.PUBLISHED
    )
    r1 = Resource.objects.create(
        learning_sheet=sheet,
        title="Two Sum",
        external_url="https://leetcode.com/problems/two-sum/",
        status=PublicationStatus.PUBLISHED,
        is_required=True,
    )
    r2 = Resource.objects.create(
        learning_sheet=sheet,
        title="Contains Duplicate",
        external_url="https://leetcode.com/problems/contains-duplicate/",
        status=PublicationStatus.PUBLISHED,
        is_required=True,
    )
    return subj, topic, sheet, r1, r2


@pytest.mark.django_db
def test_progress_idempotency_and_heatmap_anti_inflation(api_client, make_user, sample_sheet):
    student = make_user(email="prog@example.com")
    _, _, sheet, r1, r2 = sample_sheet
    api_client.force_authenticate(user=student)

    # 2026-12-18T19:00:00Z is 2026-12-19 00:30:00+05:30 in Asia/Kolkata!
    with freeze_time("2026-12-18 19:00:00"):
        res1 = api_client.put(
            f"/api/v1/progress/resources/{r1.id}/", {"is_completed": True}, format="json"
        )
        assert res1.status_code == 200
        assert res1.data["is_completed"] is True

        # Uncomplete then re-complete must NOT inflate DailyActivity count
        api_client.put(
            f"/api/v1/progress/resources/{r1.id}/", {"is_completed": False}, format="json"
        )
        api_client.put(
            f"/api/v1/progress/resources/{r1.id}/", {"is_completed": True}, format="json"
        )

        heatmap_res = api_client.get("/api/v1/progress/heatmap/?year=2026")
        assert heatmap_res.status_code == 200
        assert heatmap_res.data["total_active_days"] == 1
        assert heatmap_res.data["activities"] == [{"date": "2026-12-19", "count": 1}]

    # Sheet reflects 50% completion (1 of 2 required)
    sheet_res = api_client.get(f"/api/v1/learning-sheets/{sheet.id}/")
    assert sheet_res.status_code == 200
    assert sheet_res.data["completion_percentage"] == 50.0


@pytest.mark.django_db(transaction=True)
def test_concurrent_progress_updates_create_single_record(make_user, sample_sheet):
    from django.db import connection

    student = make_user(email="conc@example.com")
    _, _, _, r1, _ = sample_sheet

    def _complete(_):
        set_resource_completion(user=student, resource=r1, is_completed=True)

    if connection.vendor == "sqlite":
        # SQLite :memory: does not support concurrent multi-thread table writes; verify idempotency sequentially
        for i in range(6):
            _complete(i)
    else:
        with ThreadPoolExecutor(max_workers=6) as pool:
            list(pool.map(_complete, range(6)))

    assert ResourceProgress.objects.filter(user=student, resource=r1).count() == 1
    assert DailyActivity.objects.filter(user=student).count() == 1
    assert DailyActivity.objects.get(user=student).completed_resource_count == 1


@pytest.mark.django_db
def test_dashboard_welcome_message_and_roadmap_progress(api_client, make_user, sample_sheet):
    student = make_user(email="dash@example.com")
    other = make_user(email="other@example.com")
    subj, _, _, r1, r2 = sample_sheet

    roadmap = Roadmap.objects.create(
        title="Test Roadmap", slug="test-roadmap", status=PublicationStatus.PUBLISHED
    )
    linked_step = RoadmapStep.objects.create(
        roadmap=roadmap, title="Complete DSA", linked_subject=subj, display_order=1
    )
    manual_step = RoadmapStep.objects.create(
        roadmap=roadmap, title="Mock Interview", display_order=2
    )

    # Validate at most one target constraint
    with pytest.raises(ValidationError):
        RoadmapStep.objects.create(
            roadmap=roadmap,
            title="Invalid Multi Target",
            linked_subject=subj,
            linked_learning_sheet=r1.learning_sheet,
        )

    api_client.force_authenticate(user=student)
    # Complete both resources -> linked roadmap step auto-completes
    api_client.put(f"/api/v1/progress/resources/{r1.id}/", {"is_completed": True}, format="json")
    api_client.put(f"/api/v1/progress/resources/{r2.id}/", {"is_completed": True}, format="json")

    # Cannot manually toggle linked step
    bad_toggle = api_client.put(
        f"/api/v1/roadmaps/steps/{linked_step.id}/progress/", {"is_completed": True}, format="json"
    )
    assert bad_toggle.status_code == 400

    # Can toggle unlinked manual step
    ok_toggle = api_client.put(
        f"/api/v1/roadmaps/steps/{manual_step.id}/progress/", {"is_completed": True}, format="json"
    )
    assert ok_toggle.status_code == 200

    rm_res = api_client.get(f"/api/v1/roadmaps/{roadmap.slug}/")
    assert rm_res.status_code == 200
    assert rm_res.data["completion_percentage"] == 100.0

    # Student dashboard welcome message and data isolation
    dash = api_client.get("/api/v1/dashboard/")
    assert dash.status_code == 200
    assert dash.data["welcome_message"] == "Welcome to your complete placement preparation journey."
    assert dash.data["progress"]["completed_resources"] == 2

    api_client.force_authenticate(user=other)
    other_dash = api_client.get("/api/v1/dashboard/")
    assert other_dash.data["progress"]["completed_resources"] == 0
