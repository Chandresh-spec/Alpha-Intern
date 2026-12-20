# REST API Documentation

All APIs are versioned under `/api/v1/`. Interactive OpenAPI (Swagger) documentation is served at `/api/v1/docs/` when `ENABLE_API_DOCS=True` (disabled by default in production).

## Standardized Error Payload

```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Please try again later.",
    "retry_after": 60
  }
}
```

## Endpoint Catalog

### Authentication (`/api/v1/auth/`)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/auth/csrf/` | Public | Set `csrftoken` cookie and return CSRF token |
| POST | `/auth/register/` | Public + CSRF | Register unverified student and send OTP |
| POST | `/auth/verify-email/` | Public + CSRF | Atomically verify 6-digit OTP |
| POST | `/auth/resend-otp/` | Public + CSRF | Resend OTP respecting 60s cooldown & hourly limit |
| POST | `/auth/login/` | Public + CSRF | Issue HttpOnly `alpha_access` & `alpha_refresh` cookies |
| POST | `/auth/refresh/` | Cookie + CSRF | Atomic refresh token rotation & reuse detection |
| POST | `/auth/logout/` | Verified + CSRF | Revoke current `UserSession` and clear cookies |
| POST | `/auth/logout-all/` | Verified + CSRF | Revoke all user sessions |
| POST | `/auth/forgot-password/` | Public + CSRF | Request password reset OTP (anti-enumeration) |
| POST | `/auth/reset-password/` | Public + CSRF | Verify OTP, set password, revoke all sessions |
| POST | `/auth/change-password/` | Verified + CSRF | Change password and revoke all sessions |
| GET | `/auth/sessions/` | Verified | List user's active sessions |
| DELETE | `/auth/sessions/{id}/` | Verified + CSRF | Revoke a specific owned session |

### User, Dashboard, Learning, Progress & Roadmaps
- `GET/PATCH/DELETE /api/v1/users/me/` — View, update, or deactivate own account.
- `GET /api/v1/dashboard/` — Consolidated per-user dashboard payload.
- `GET /api/v1/subjects/`, `/subjects/{slug}/`, `/subjects/{slug}/topics/` — Published subjects & topics.
- `GET /api/v1/topics/{id}/`, `/topics/{id}/sheets/` — Topic details & sheets.
- `GET /api/v1/learning-sheets/{id}/`, `GET /api/v1/resources/{id}/`, `POST /api/v1/resources/{id}/access/`.
- `GET /api/v1/progress/`, `/progress/subjects/{id}/`, `/progress/topics/{id}/`, `PUT /api/v1/progress/resources/{id}/`, `GET /api/v1/progress/heatmap/`, `GET /api/v1/progress/continue-learning/`.
- `GET /api/v1/roadmaps/`, `/roadmaps/{slug}/`, `/roadmaps/{id}/progress/`, `PUT /api/v1/roadmaps/steps/{id}/progress/`.

### Dummy Payments (`/api/v1/payments/`) & Admin (`/api/v1/admin/`)
- `POST/GET /api/v1/payments/orders/`, `GET /api/v1/payments/orders/{id}/`, `POST /api/v1/payments/dummy/{id}/simulate/` (disabled in prod).
- `/api/v1/admin/subjects/`, `/admin/topics/`, `/admin/learning-sheets/`, `/admin/resources/`, `/admin/roadmaps/`, `/admin/roadmap-steps/` (Content Manager or Admin; publishing requires `CanPublishContent`).
- `/api/v1/admin/users/`, `/admin/audit-logs/`, `/admin/payments/`, `/admin/statistics/` (Platform Admin / Super Admin only).
