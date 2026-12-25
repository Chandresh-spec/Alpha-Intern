"""Views for user self-profile and admin user management."""

from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from apps.accounts.models import User
from apps.accounts.permissions import IsPlatformAdmin, IsVerifiedActiveUser
from apps.accounts.serializers import (
    AdminUserListSerializer,
    AdminUserRoleUpdateSerializer,
    AdminUserStatusUpdateSerializer,
    UserProfileSerializer,
)
from apps.accounts.services import (
    admin_update_user_role,
    admin_update_user_status,
    deactivate_own_account,
    update_user_profile,
)
from apps.audit.models import AuditLog
from apps.audit.serializers import AuditLogSerializer


class MeProfileView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update, or deactivate the currently authenticated user's profile."""

    permission_classes = [IsVerifiedActiveUser]
    serializer_class = UserProfileSerializer

    def get_object(self):
        return User.objects.select_related("profile", "student_profile", "address_info").get(
            pk=self.request.user.pk
        )

    def perform_update(self, serializer):
        serializer.instance = update_user_profile(self.request.user, serializer.validated_data)

    def destroy(self, request, *args, **kwargs):
        deactivate_own_account(request.user, request=request)
        from apps.authentication.cookies import clear_auth_cookies

        response = Response(
            {"message": "Your account has been deactivated."},
            status=status.HTTP_200_OK,
        )
        clear_auth_cookies(response)
        return response


class AdminUserViewSet(viewsets.ReadOnlyModelViewSet):
    """Admin-only user management (Content Managers are excluded)."""

    permission_classes = [IsPlatformAdmin]
    serializer_class = AdminUserListSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["account_status", "role", "is_email_verified"]
    search_fields = [
        "email",
        "profile__first_name",
        "profile__last_name",
        "student_profile__college",
        "student_profile__target_role",
    ]
    ordering_fields = ["created_at", "last_login"]
    ordering = ["-created_at"]

    def get_queryset(self):
        return User.objects.select_related("profile", "student_profile", "address_info").all()

    @action(detail=True, methods=["post"], url_path="status")
    def set_status(self, request, pk=None):
        target_user = self.get_object()
        serializer = AdminUserStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            updated = admin_update_user_status(
                admin_user=request.user,
                target_user=target_user,
                new_status=serializer.validated_data["account_status"],
                reason=serializer.validated_data["reason"],
                request=request,
            )
        except ValueError as exc:
            raise ValidationError(str(exc)) from exc
        except PermissionError as exc:
            raise PermissionDenied(str(exc)) from exc
        return Response(AdminUserListSerializer(updated).data)

    @action(detail=True, methods=["post"], url_path="role")
    def set_role(self, request, pk=None):
        target_user = self.get_object()
        serializer = AdminUserRoleUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            updated = admin_update_user_role(
                admin_user=request.user,
                target_user=target_user,
                new_role=serializer.validated_data["role"],
                can_publish_content=serializer.validated_data.get("can_publish_content"),
                request=request,
            )
        except PermissionError as exc:
            raise PermissionDenied(str(exc)) from exc
        return Response(AdminUserListSerializer(updated).data)

    @action(detail=True, methods=["post"], url_path="revoke-sessions")
    def revoke_sessions(self, request, pk=None):
        from apps.authentication.services import revoke_all_user_sessions

        target_user = self.get_object()
        count = revoke_all_user_sessions(
            user=target_user,
            reason="REVOKED_BY_ADMIN",
            actor=request.user,
            request=request,
        )
        return Response({"revoked_sessions": count})

    @action(detail=True, methods=["get"], url_path="audit-history")
    def audit_history(self, request, pk=None):
        target_user = self.get_object()
        logs = (
            AuditLog.objects.filter(actor=target_user)
            .select_related("actor", "actor__profile")
            .order_by("-created_at")[:50]
        )
        return Response(AuditLogSerializer(logs, many=True).data)
