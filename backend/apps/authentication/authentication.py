"""Cookie-based JWT authentication with explicit CSRF enforcement and session check."""

from django.conf import settings
from django.middleware.csrf import CsrfViewMiddleware
from rest_framework import exceptions
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import TokenError

from apps.authentication.models import UserSession


def _dummy_get_response(request):
    return None


class CookieJWTAuthentication(JWTAuthentication):
    """Authenticate requests via HttpOnly JWT cookie (with CSRF check on unsafe methods)."""

    def enforce_csrf(self, request) -> None:
        check = CsrfViewMiddleware(_dummy_get_response)
        check.process_request(request)
        reason = check.process_view(request, None, (), {})
        if reason:
            raise exceptions.PermissionDenied(f"CSRF Failed: {reason}")

    def authenticate(self, request):
        raw_token = request.COOKIES.get(settings.AUTH_ACCESS_COOKIE_NAME)
        using_cookie = bool(raw_token)

        if not raw_token:
            header = self.get_header(request)
            if header is None:
                return None
            raw_token = self.get_raw_token(header)
            if raw_token is None:
                return None

        validated_token = self.get_validated_token(raw_token)
        if using_cookie and request.method not in ("GET", "HEAD", "OPTIONS", "TRACE"):
            self.enforce_csrf(request)

        user = self.get_user(validated_token)
        if not user.can_login:
            raise exceptions.AuthenticationFailed("User account is inactive or unverified.")

        session_id = validated_token.get("sid")
        if session_id:
            session = UserSession.objects.filter(id=session_id, user=user).first()
            if not session or not session.is_active:
                raise exceptions.AuthenticationFailed("Session has been revoked or expired.")
            request.auth_session_id = session.id

        return (user, validated_token)


class OptionalCookieJWTAuthentication(CookieJWTAuthentication):
    """For AllowAny views that optionally personalize without rejecting expired/stale cookies."""

    def authenticate(self, request):
        try:
            return super().authenticate(request)
        except (exceptions.AuthenticationFailed, TokenError):
            return None
