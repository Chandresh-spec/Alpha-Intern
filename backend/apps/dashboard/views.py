from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsPlatformAdmin, IsVerifiedActiveUser
from apps.dashboard.selectors import get_platform_statistics, get_student_dashboard_payload


class StudentDashboardView(APIView):
    permission_classes = [IsVerifiedActiveUser]

    def get(self, request):
        return Response(get_student_dashboard_payload(user=request.user))


class AdminStatisticsView(APIView):
    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        return Response(get_platform_statistics())
