# Application Security Hardening

- **Password Hashing:** Argon2 (`Argon2PasswordHasher`) primary hasher.
- **Session & Token Security:** HttpOnly cookies (`alpha_access` 15m, `alpha_refresh` 7d), refresh token rotation + reuse detection revoking the token family, session revocation, and `Secure` + `SameSite` flags in production.
- **CSRF Protection:** `EnforceCSRFMixin` + `CookieJWTAuthentication` enforce `CsrfViewMiddleware` across all unsafe endpoints including authentication routes.
- **Input & URL Safety:** `validate_safe_external_url` blocks non-HTTP(S) schemes (`javascript:`, `data:`, `file:`) and private/loopback/metadata IP targets. YouTube embeds restrict to validated 11-char IDs via `youtube-nocookie.com`.
- **RBAC & IDOR Prevention:** API-level permission classes (`IsVerifiedActiveUser`, `IsContentManagerOrAdmin`, `CanPublishContent`, `IsPlatformAdmin`, `IsSuperAdmin`, `IsOwnerOrAdmin`) enforce isolation across students, content managers, and admins.
- **Production Fail-Fast:** `config/settings/production.py` raises `ImproperlyConfigured` if `DJANGO_SECRET_KEY`, `JWT_SIGNING_KEY`, or `OTP_HMAC_SECRET` are missing or contain placeholder values.
- **HTTP Security Headers:** Nginx enforces `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy`.
