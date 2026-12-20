"""Selectors and database aggregations for student progress and activity heatmaps."""

from collections import defaultdict
from datetime import date, timedelta

from django.db.models import Q
from django.utils import timezone

from apps.common.cache import cache_get_or_set
from apps.learning.models import PublicationStatus, Resource, Subject, Topic
from apps.progress.models import DailyActivity, DailyPlanTask, ResourceBookmark, ResourceProgress
from apps.progress.services import get_user_local_date


def _published_required_resources_qs():
    return Resource.objects.filter(
        status=PublicationStatus.PUBLISHED,
        is_required=True,
        learning_sheet__status=PublicationStatus.PUBLISHED,
        learning_sheet__topic__status=PublicationStatus.PUBLISHED,
        learning_sheet__topic__subject__status=PublicationStatus.PUBLISHED,
    ).filter(
        Q(learning_sheet__topic__parent__isnull=True)
        | Q(learning_sheet__topic__parent__status=PublicationStatus.PUBLISHED)
    )


def get_user_resource_progress_map(*, user, resource_ids: list) -> dict[str, ResourceProgress]:
    if not resource_ids:
        return {}
    rows = ResourceProgress.objects.filter(user=user, resource_id__in=resource_ids)
    return {str(r.resource_id): r for r in rows}


def get_user_subject_completion(*, user, subject_id) -> dict:
    total = (
        _published_required_resources_qs()
        .filter(learning_sheet__topic__subject_id=subject_id)
        .count()
    )
    if total == 0:
        return {"total_required": 0, "completed_required": 0, "completion_percentage": 0.0}

    completed = ResourceProgress.objects.filter(
        user=user,
        is_completed=True,
        resource__in=_published_required_resources_qs().filter(
            learning_sheet__topic__subject_id=subject_id
        ),
    ).count()
    return {
        "total_required": total,
        "completed_required": completed,
        "completion_percentage": round((completed / total) * 100, 2),
    }


def get_user_topic_progress_map(*, user, subject_id=None) -> dict[str, float]:
    """Compute completion percentage for each topic including published descendant topics."""
    topic_qs = Topic.objects.filter(
        status=PublicationStatus.PUBLISHED,
        subject__status=PublicationStatus.PUBLISHED,
    ).filter(Q(parent__isnull=True) | Q(parent__status=PublicationStatus.PUBLISHED))
    if subject_id:
        topic_qs = topic_qs.filter(subject_id=subject_id)

    topics = list(topic_qs.values("id", "parent_id"))
    children_map: dict[str, list[str]] = defaultdict(list)
    for t in topics:
        if t["parent_id"]:
            children_map[str(t["parent_id"])].append(str(t["id"]))

    res_qs = _published_required_resources_qs()
    if subject_id:
        res_qs = res_qs.filter(learning_sheet__topic__subject_id=subject_id)

    resource_rows = list(res_qs.values("id", "learning_sheet__topic_id"))
    completed_ids = set(
        str(x)
        for x in ResourceProgress.objects.filter(
            user=user,
            is_completed=True,
            resource_id__in=[r["id"] for r in resource_rows],
        ).values_list("resource_id", flat=True)
    )

    direct_counts: dict[str, list[int]] = defaultdict(lambda: [0, 0])
    for r in resource_rows:
        tid = str(r["learning_sheet__topic_id"])
        direct_counts[tid][0] += 1
        if str(r["id"]) in completed_ids:
            direct_counts[tid][1] += 1

    memo: dict[str, tuple[int, int]] = {}

    def _agg(tid: str) -> tuple[int, int]:
        if tid in memo:
            return memo[tid]
        total, comp = direct_counts[tid]
        for child_id in children_map.get(tid, []):
            ct, cc = _agg(child_id)
            total += ct
            comp += cc
        memo[tid] = (total, comp)
        return memo[tid]

    result: dict[str, float] = {}
    for t in topics:
        tid = str(t["id"])
        total, comp = _agg(tid)
        result[tid] = round((comp / total) * 100, 2) if total > 0 else 0.0
    return result


def get_user_day_streak(*, user) -> int:
    """Calculate current consecutive active days streak in user's local timezone."""
    today = get_user_local_date(user, timezone.now())
    active_dates = set(
        DailyActivity.objects.filter(user=user, activity_count__gt=0)
        .order_by("-activity_date")
        .values_list("activity_date", flat=True)[:366]
    )
    if not active_dates:
        return 0
    cursor = today if today in active_dates else (today - timedelta(days=1))
    if cursor not in active_dates:
        return 0
    streak = 0
    while cursor in active_dates:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


def get_user_overall_progress(*, user) -> dict:
    """Compute cached overall and per-subject progress summary for a student."""

    def _load() -> dict:
        subjects = list(
            Subject.objects.filter(status=PublicationStatus.PUBLISHED).order_by(
                "display_order", "title"
            )
        )
        req_resources = list(
            _published_required_resources_qs().values(
                "id",
                "resource_type",
                "learning_sheet__topic_id",
                "learning_sheet__topic__subject_id",
            )
        )
        completed_ids = set(
            str(x)
            for x in ResourceProgress.objects.filter(
                user=user,
                is_completed=True,
                resource_id__in=[r["id"] for r in req_resources],
            ).values_list("resource_id", flat=True)
        )

        subj_totals: dict[str, list[int]] = defaultdict(lambda: [0, 0])
        topic_totals: dict[str, list[int]] = defaultdict(lambda: [0, 0])
        topic_to_subject: dict[str, str] = {}
        problems_solved = 0
        notes_completed = 0

        for r in req_resources:
            sid = str(r["learning_sheet__topic__subject_id"])
            tid = str(r["learning_sheet__topic_id"])
            topic_to_subject[tid] = sid
            subj_totals[sid][0] += 1
            topic_totals[tid][0] += 1
            if str(r["id"]) in completed_ids:
                subj_totals[sid][1] += 1
                topic_totals[tid][1] += 1
                if r["resource_type"] == Resource.ResourceType.PROBLEM:
                    problems_solved += 1
                elif r["resource_type"] in {
                    Resource.ResourceType.NOTES,
                    Resource.ResourceType.PDF,
                    Resource.ResourceType.DOCUMENTATION,
                }:
                    notes_completed += 1

        total_required = len(req_resources)
        completed_required = len(completed_ids)
        overall_pct = (
            round((completed_required / total_required) * 100, 2) if total_required else 0.0
        )

        subj_topic_counts: dict[str, list[int]] = defaultdict(lambda: [0, 0])
        for tid, (tot, comp) in topic_totals.items():
            sid = topic_to_subject[tid]
            if tot > 0:
                subj_topic_counts[sid][0] += 1
                if comp == tot:
                    subj_topic_counts[sid][1] += 1

        completed_topics = sum(1 for tot, comp in topic_totals.values() if tot > 0 and comp == tot)
        total_topics = sum(1 for tot, _ in topic_totals.values() if tot > 0)
        bookmarks_count = ResourceBookmark.objects.filter(user=user).count()

        subject_progress = []
        for s in subjects:
            sid = str(s.id)
            tot, comp = subj_totals[sid]
            t_tot, t_comp = subj_topic_counts[sid]
            pct = round((comp / tot) * 100, 2) if tot else 0.0
            subject_progress.append(
                {
                    "subject_id": sid,
                    "title": s.title,
                    "slug": s.slug,
                    "icon": s.icon,
                    "total_required": tot,
                    "completed_required": comp,
                    "total_topics": t_tot,
                    "completed_topics": t_comp,
                    "completion_percentage": pct,
                }
            )

        return {
            "overall_completion_percentage": overall_pct,
            "completed_resources": completed_required,
            "total_resources": total_required,
            "completed_topics": completed_topics,
            "total_topics": total_topics,
            "problems_solved": problems_solved,
            "notes_saved": bookmarks_count + notes_completed,
            "day_streak": get_user_day_streak(user=user),
            "subject_progress": subject_progress,
        }

    return cache_get_or_set(
        f"user:{user.id}:progress", _load, ttl_seconds=60, namespace="user_progress"
    )


def get_or_init_today_plan(*, user) -> list[DailyPlanTask]:
    """Return today's plan tasks for the student, initializing defaults on first visit."""
    today = get_user_local_date(user, timezone.now())
    tasks = list(DailyPlanTask.objects.filter(user=user, task_date=today))
    if not tasks:
        defaults = [
            "Revise DSA: Core patterns & arrays",
            "Solve 3 practice problems",
            "Watch 1 concept walkthrough",
            "Review Core CS revision notes",
        ]
        tasks = DailyPlanTask.objects.bulk_create(
            [
                DailyPlanTask(user=user, title=title, task_date=today, display_order=idx)
                for idx, title in enumerate(defaults, start=1)
            ]
        )
    return tasks


def get_user_heatmap(*, user, year: int | None = None) -> dict:
    """Return 365-day rolling or calendar-year DailyActivity heatmap."""
    local_today = get_user_local_date(user, timezone.now())
    if year is not None:
        start_date = date(year, 1, 1)
        end_date = date(year, 12, 31)
        target_year = year
    else:
        end_date = local_today
        start_date = local_today - timedelta(days=364)
        target_year = local_today.year

    rows = DailyActivity.objects.filter(
        user=user,
        activity_date__gte=start_date,
        activity_date__lte=end_date,
        activity_count__gt=0,
    ).order_by("activity_date")

    activities = [
        {"date": row.activity_date.isoformat(), "count": row.activity_count} for row in rows
    ]
    total_active_days = len(activities)
    total_count = sum(a["count"] for a in activities)

    return {
        "year": target_year,
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat(),
        "total_active_days": total_active_days,
        "total_activities": total_count,
        "activities": activities,
    }


def get_continue_learning_items(*, user, limit: int = 5) -> list[dict]:
    """Return most recently accessed published resources and their parent learning sheets."""
    rows = (
        ResourceProgress.objects.filter(
            user=user,
            last_accessed_at__isnull=False,
            resource__status=PublicationStatus.PUBLISHED,
            resource__learning_sheet__status=PublicationStatus.PUBLISHED,
            resource__learning_sheet__topic__status=PublicationStatus.PUBLISHED,
            resource__learning_sheet__topic__subject__status=PublicationStatus.PUBLISHED,
        )
        .filter(
            Q(resource__learning_sheet__topic__parent__isnull=True)
            | Q(resource__learning_sheet__topic__parent__status=PublicationStatus.PUBLISHED)
        )
        .select_related(
            "resource",
            "resource__learning_sheet",
            "resource__learning_sheet__topic",
            "resource__learning_sheet__topic__subject",
        )
        .order_by("-last_accessed_at")[:limit]
    )
    return [
        {
            "resource_id": str(rp.resource.id),
            "resource_title": rp.resource.title,
            "resource_type": rp.resource.resource_type,
            "is_completed": rp.is_completed,
            "last_accessed_at": rp.last_accessed_at.isoformat() if rp.last_accessed_at else None,
            "learning_sheet_id": str(rp.resource.learning_sheet.id),
            "learning_sheet_title": rp.resource.learning_sheet.title,
            "topic_title": rp.resource.learning_sheet.topic.title,
            "subject_title": rp.resource.learning_sheet.topic.subject.title,
            "subject_slug": rp.resource.learning_sheet.topic.subject.slug,
        }
        for rp in rows
    ]
