# Testing & Quality Assurance

## Backend Automated Tests (Pytest)

Run against SQLite (quick local check) or real PostgreSQL 16 + Redis (recommended / CI):

```bash
cd backend
DJANGO_SETTINGS_MODULE=config.settings.test pytest tests -v
ruff check .
ruff format --check .
```

Coverage includes:
- Registration, OTP verification, expiration, cooldown, and replay prevention
- JWT refresh rotation, reuse detection revoking token families, and session IDOR protection
- Explicit CSRF enforcement on unsafe authentication and API routes
- RBAC matrix (Student, Content Manager with/without publish permission, Admin)
- Publication hierarchy visibility and `on_commit` cache invalidation
- Concurrent/idempotent resource progress updates and heatmap anti-inflation (`Asia/Kolkata`)
- Roadmap linked & manual progress calculation
- Distributed sliding-window rate limiter concurrency behavior
- Audit log append-only enforcement and secret redaction
- Dummy payment idempotency, duplicate event handling, and production disablement

## Frontend Checks & End-to-End Tests (Playwright)

```bash
cd frontend
npm run typecheck
npm run lint
npm run build
npx playwright test
```
