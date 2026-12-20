# Authentication & Session Security

Alpha Intern uses **Argon2** password hashing, **Redis HMAC-SHA256 OTPs**, **HttpOnly JWT cookies**, persistent **`UserSession`** records, and **explicit CSRF validation** on all unsafe requests.

## OTP Verification Flow

```mermaid
sequenceDiagram
    participant C as Student Browser
    participant A as Django Auth API
    participant R as Security Redis (Lua)
    participant W as Celery Worker

    C->>A: POST /api/v1/auth/register/
    A->>R: Lua ISSUE_OTP (cooldown + hourly limit + HMAC hash)
    A->>A: Create unverified User + AuditLog
    A->>W: on_commit -> send_otp_email (kwargs redacted)
    A-->>C: 201 Created
    C->>A: POST /api/v1/auth/verify-email/ (email, otp)
    A->>R: Lua VERIFY_OTP (attempts <= 5, constant hash match, DEL)
    A->>A: Mark is_email_verified=True + OutboxEvent(WELCOME_EMAIL)
    A-->>C: 200 OK
```

## JWT Rotation & Reuse Detection Flow

```mermaid
sequenceDiagram
    participant C as Browser (Single-Flight)
    participant A as Django Auth API
    participant DB as PostgreSQL (UserSession)

    C->>A: POST /api/v1/auth/refresh/ (HttpOnly alpha_refresh + X-CSRFToken)
    A->>DB: Check RotatedRefreshToken(jti)
    alt JTI already rotated (REUSE DETECTED)
        A->>DB: Revoke all sessions in token_family_id + AuditLog
        A-->>C: 401 Unauthorized + Clear Cookies
    else Valid active session
        A->>DB: SELECT FOR UPDATE UserSession
        A->>DB: Record old JTI in RotatedRefreshToken, save new JTI
        A-->>C: 200 OK + New HttpOnly alpha_access & alpha_refresh
    end
```

## Cookie Scoping & CSRF

- `alpha_access`: `HttpOnly`, `Path=/api/v1/`, lifetime 15 minutes, `Secure` in production.
- `alpha_refresh`: `HttpOnly`, `Path=/api/v1/auth/`, lifetime 7 days, `Secure` in production.
- Unsafe HTTP methods (`POST`, `PUT`, `PATCH`, `DELETE`) enforce `CsrfViewMiddleware` via `EnforceCSRFMixin` and `CookieJWTAuthentication`, including `/auth/login/`, `/auth/register/`, and `/auth/refresh/`.
- Frontend implements a single-flight lock (`refreshInFlight` promise) so parallel 401 responses trigger exactly one refresh request.
