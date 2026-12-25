"""Selectors for consolidated student dashboard and admin platform statistics."""

from datetime import timedelta

from django.db.models import Count, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone

from apps.accounts.models import User
from apps.accounts.serializers import UserProfileSerializer
from apps.common.cache import cache_get_or_set
from apps.learning.models import PublicationStatus, Resource, Subject, Topic
from apps.learning.selectors import get_published_subjects_data
from apps.payments.models import PaymentOrder, PaymentStatus
from apps.progress.models import DailyActivity
from apps.progress.selectors import (
    get_continue_learning_items,
    get_user_heatmap,
    get_user_overall_progress,
)
from apps.roadmaps.selectors import get_published_roadmaps_data


def get_student_dashboard_payload(*, user) -> dict:
    """Return consolidated student dashboard payload cached strictly per user."""

    def _load() -> dict:
        progress = get_user_overall_progress(user=user)
        subjects = get_published_subjects_data()
        progress_by_subj = {s["subject_id"]: s for s in progress["subject_progress"]}
        enriched_subjects = [
            {
                **s,
                "total_required": progress_by_subj.get(s["id"], {}).get("total_required", 0),
                "completed_required": progress_by_subj.get(s["id"], {}).get(
                    "completed_required", 0
                ),
                "total_topics": progress_by_subj.get(s["id"], {}).get("total_topics", 0),
                "completed_topics": progress_by_subj.get(s["id"], {}).get("completed_topics", 0),
                "completion_percentage": progress_by_subj.get(s["id"], {}).get(
                    "completion_percentage", 0.0
                ),
            }
            for s in subjects
        ]

        student_obj = User.objects.select_related("profile", "student_profile", "address_info").get(
            pk=user.pk
        )
        return {
            "welcome_message": "Welcome to your complete placement preparation journey.",
            "student": UserProfileSerializer(student_obj).data,
            "continue_learning": get_continue_learning_items(user=user, limit=5),
            "progress": progress,
            "subjects": enriched_subjects,
            "roadmaps": get_published_roadmaps_data(),
            "heatmap": get_user_heatmap(user=user),
        }

    return cache_get_or_set(
        f"user:{user.id}:dashboard", _load, ttl_seconds=60, namespace="dashboard"
    )


def compute_platform_statistics() -> dict:
    """Compute aggregate platform statistics for authorized administrators."""
    now = timezone.now()
    since_date = (now - timedelta(days=14)).date()

    students_qs = User.objects.filter(role=User.Role.STUDENT)
    total_students = students_qs.count()
    verified_students = students_qs.filter(is_email_verified=True).count()
    active_students = students_qs.filter(
        is_active=True,
        account_status=User.AccountStatus.ACTIVE,
        is_email_verified=True,
    ).count()

    daily_regs = list(
        students_qs.filter(created_at__date__gte=since_date)
        .annotate(day=TruncDate("created_at"))
        .values("day")
        .annotate(count=Count("id"))
        .order_by("day")
    )
    daily_activity = list(
        DailyActivity.objects.filter(activity_date__gte=since_date)
        .values("activity_date")
        .annotate(completions=Sum("completed_resource_count"))
        .order_by("activity_date")
    )

    payment_totals = PaymentOrder.objects.aggregate(
        total_orders=Count("id"),
        total_amount=Sum("amount"),
    )
    succeeded_orders = PaymentOrder.objects.filter(status=PaymentStatus.SUCCESS).count()

    return {
        "total_registered_students": total_students,
        "verified_students": verified_students,
        "active_students": active_students,
        "published_subjects": Subject.objects.filter(status=PublicationStatus.PUBLISHED).count(),
        "published_topics": Topic.objects.filter(status=PublicationStatus.PUBLISHED).count(),
        "published_resources": Resource.objects.filter(status=PublicationStatus.PUBLISHED).count(),
        "published_roadmaps": len(get_published_roadmaps_data()),
        "daily_registrations": [
            {"date": row["day"].isoformat(), "count": row["count"]} for row in daily_regs
        ],
        "learning_completion_activity": [
            {"date": row["activity_date"].isoformat(), "completions": row["completions"] or 0}
            for row in daily_activity
        ],
        "dummy_payments": {
            "total_orders": payment_totals["total_orders"] or 0,
            "succeeded_orders": succeeded_orders,
            "total_test_amount": str(payment_totals["total_amount"] or "0.00"),
            "is_test_only": True,
        },
    }


def get_platform_statistics() -> dict:
    return cache_get_or_set(
        "platform:statistics",
        compute_platform_statistics,
        ttl_seconds=300,
        namespace="platform_stats",
    )
