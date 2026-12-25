"""Audit log admin API views."""

from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, generics

from apps.accounts.permissions import IsPlatformAdmin
from apps.audit.models import AuditLog
from apps.audit.serializers import AuditLogSerializer
from apps.common.pagination import AuditCursorPagination


class AdminAuditLogListView(generics.ListAPIView):
    """Paginated, filterable read-only audit log viewer for authorized admins."""

    permission_classes = [IsPlatformAdmin]
    serializer_class = AuditLogSerializer
    pagination_class = AuditCursorPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = [
        "action",
        "event_category",
        "outcome",
        "actor",
        "target_object_type",
        "target_object_id",
    ]
    search_fields = ["action", "target_object_id", "request_id", "actor__email"]

    def get_queryset(self):
        qs = AuditLog.objects.select_related("actor", "actor__profile").all()
        date_from = self.request.query_params.get("date_from")
        date_to = self.request.query_params.get("date_to")
        if date_from:
            qs = qs.filter(created_at__date__gte=date_from)
        if date_to:
            qs = qs.filter(created_at__date__lte=date_to)
        return qs
