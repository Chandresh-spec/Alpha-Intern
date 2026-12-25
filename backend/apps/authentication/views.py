"""Authentication, OTP verification, JWT refresh, and session management views."""

from django.conf import settings
from django.middleware.csrf import CsrfViewMiddleware, get_token
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import exceptions, generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsVerifiedActiveUser
from apps.accounts.serializers import UserProfileSerializer
from apps.authentication.cookies import clear_auth_cookies, set_auth_cookies
from apps.authentication.models import UserSession
from apps.authentication.serializers import (
    ChangePasswordSerializer,
    ForgotPasswordSerializer,
    LoginSendOTPSerializer,
    LoginSerializer,
    LoginVerifyOTPSerializer,
    RegisterCompleteSerializer,
    RegisterSendOTPSerializer,
    RegisterSerializer,
    RegisterVerifyOTPSerializer,
    ResendOTPSerializer,
    ResetPasswordSerializer,
    UserSessionSerializer,
    VerifyEmailSerializer,
)
from apps.authentication.services import (
    change_password,
    complete_student_registration,
    login_user,
    logout_current_session,
    register_student,
    request_password_reset,
    resend_verification_otp,
    reset_password,
    revoke_all_user_sessions,
    revoke_single_session,
    safe_refresh_session_tokens,
    send_login_otp,
    send_registration_otp,
    verify_login_otp,
    verify_registration_otp,
    verify_student_email,
)


def _dummy_get_response(request):
    return None


class EnforceCSRFMixin:
    """Explicitly enforce CSRF validation on unsafe requests, including AllowAny auth endpoints."""

    def get_authenticate_header(self, request):
        return 'Bearer realm="api"'

    def initial(self, request, *args, **kwargs):
        if request.method not in ("GET", "HEAD", "OPTIONS", "TRACE"):
            check = CsrfViewMiddleware(_dummy_get_response)
            check.process_request(request)
            reason = check.process_view(request, None, (), {})
            if reason:
                raise exceptions.PermissionDenied(f"CSRF Failed: {reason}")
        return super().initial(request, *args, **kwargs)


class CSRFTokenView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @method_decorator(ensure_csrf_cookie)
    def get(self, request):
        return Response({"csrfToken": get_token(request)}, status=status.HTTP_200_OK)


class RegisterSendOTPView(EnforceCSRFMixin, APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = RegisterSendOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = send_registration_otp(
            email=serializer.validated_data["email"],
            request=request,
        )
        return Response(result, status=status.HTTP_200_OK)


class RegisterVerifyOTPView(EnforceCSRFMixin, APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = RegisterVerifyOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = verify_registration_otp(
            email=serializer.validated_data["email"],
            otp_code=serializer.validated_data["otp"],
            request=request,
        )
        return Response(result, status=status.HTTP_200_OK)


class RegisterCompleteView(EnforceCSRFMixin, APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = RegisterCompleteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user, access_token, refresh_token = complete_student_registration(
            data=serializer.validated_data,
            request=request,
        )
        response = Response(
            {
                "message": "Registration complete! Welcome to Alpha Intern.",
                "user": UserProfileSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )
        set_auth_cookies(response, access_token=access_token, refresh_token=refresh_token)
        get_token(request)
        return response


class RegisterView(EnforceCSRFMixin, APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = register_student(
            full_name=serializer.validated_data["full_name"],
            email=serializer.validated_data["email"],
            password=serializer.validated_data["password"],
            phone_number=serializer.validated_data.get("phone_number"),
            request=request,
        )
        return Response(result, status=status.HTTP_201_CREATED)


class VerifyEmailView(EnforceCSRFMixin, APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = VerifyEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = verify_student_email(
            email=serializer.validated_data["email"],
            otp_code=serializer.validated_data["otp"],
            request=request,
        )
        return Response(result, status=status.HTTP_200_OK)


class ResendOTPView(EnforceCSRFMixin, APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = ResendOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = resend_verification_otp(
            email=serializer.validated_data["email"],
            request=request,
        )
        return Response(result, status=status.HTTP_200_OK)


class LoginSendOTPView(EnforceCSRFMixin, APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = LoginSendOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = send_login_otp(
            email=serializer.validated_data["email"],
            request=request,
        )
        return Response(result, status=status.HTTP_200_OK)


class LoginVerifyOTPView(EnforceCSRFMixin, APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = LoginVerifyOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user, access_token, refresh_token = verify_login_otp(
            email=serializer.validated_data["email"],
            otp_code=serializer.validated_data["otp"],
            request=request,
        )
        response = Response(
            {"user": UserProfileSerializer(user).data},
            status=status.HTTP_200_OK,
        )
        set_auth_cookies(response, access_token=access_token, refresh_token=refresh_token)
        get_token(request)
        return response


class LoginView(EnforceCSRFMixin, APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user, access_token, refresh_token = login_user(
            email=serializer.validated_data["email"],
            password=serializer.validated_data["password"],
            request=request,
        )
        response = Response(
            {"user": UserProfileSerializer(user).data},
            status=status.HTTP_200_OK,
        )
        set_auth_cookies(response, access_token=access_token, refresh_token=refresh_token)
        get_token(request)
        return response


class RefreshTokenView(EnforceCSRFMixin, APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.AUTH_REFRESH_COOKIE_NAME)
        try:
            new_access, new_refresh = safe_refresh_session_tokens(
                raw_refresh_token=raw_refresh,
                request=request,
            )
        except exceptions.AuthenticationFailed:
            response = Response(
                {
                    "error": {
                        "code": "AUTHENTICATION_FAILED",
                        "message": "Session expired or invalid.",
                    }
                },
                status=status.HTTP_401_UNAUTHORIZED,
            )
            if raw_refresh:
                clear_auth_cookies(response)
            return response

        response = Response({"refreshed": True}, status=status.HTTP_200_OK)
        set_auth_cookies(response, access_token=new_access, refresh_token=new_refresh)
        return response


class LogoutView(EnforceCSRFMixin, APIView):
    permission_classes = [IsVerifiedActiveUser]

    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.AUTH_REFRESH_COOKIE_NAME)
        logout_current_session(
            user=request.user,
            session_id=getattr(request, "auth_session_id", None),
            raw_refresh_token=raw_refresh,
            request=request,
        )
        response = Response({"message": "Logged out successfully."}, status=status.HTTP_200_OK)
        clear_auth_cookies(response)
        return response


class LogoutAllView(EnforceCSRFMixin, APIView):
    permission_classes = [IsVerifiedActiveUser]

    def post(self, request):
        count = revoke_all_user_sessions(
            user=request.user,
            reason="LOGOUT_ALL",
            request=request,
        )
        response = Response(
            {"message": "Logged out from all devices.", "revoked_sessions": count},
            status=status.HTTP_200_OK,
        )
        clear_auth_cookies(response)
        return response


class ForgotPasswordView(EnforceCSRFMixin, APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = request_password_reset(
            email=serializer.validated_data["email"],
            request=request,
        )
        return Response(result, status=status.HTTP_200_OK)


class ResetPasswordView(EnforceCSRFMixin, APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = reset_password(
            email=serializer.validated_data["email"],
            otp_code=serializer.validated_data["otp"],
            new_password=serializer.validated_data["new_password"],
            request=request,
        )
        response = Response(result, status=status.HTTP_200_OK)
        clear_auth_cookies(response)
        return response


class ChangePasswordView(EnforceCSRFMixin, APIView):
    permission_classes = [IsVerifiedActiveUser]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = change_password(
            user=request.user,
            old_password=serializer.validated_data["old_password"],
            new_password=serializer.validated_data["new_password"],
            request=request,
        )
        response = Response(result, status=status.HTTP_200_OK)
        clear_auth_cookies(response)
        return response


class SessionListView(generics.ListAPIView):
    permission_classes = [IsVerifiedActiveUser]
    serializer_class = UserSessionSerializer

    def get_queryset(self):
        return UserSession.objects.filter(
            user=self.request.user,
            revoked_at__isnull=True,
            expires_at__gt=timezone.now(),
        ).order_by("-last_active_at")

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["current_session_id"] = getattr(self.request, "auth_session_id", None)
        return ctx


class SessionRevokeView(EnforceCSRFMixin, APIView):
    permission_classes = [IsVerifiedActiveUser]

    def delete(self, request, session_id):
        revoke_single_session(user=request.user, session_id=session_id, request=request)
        response = Response({"message": "Session revoked."}, status=status.HTTP_200_OK)
        if str(getattr(request, "auth_session_id", "")) == str(session_id):
            clear_auth_cookies(response)
        return response
