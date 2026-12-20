# Alpha Intern — Placement Preparation Platform (V1)

**Alpha Intern** is a production-oriented, scalable full-stack placement preparation platform for software engineering and technical interview preparation.

> *"Welcome to your complete placement preparation journey."*

## Key Features (V1)

- **Secure Cookie-Based Authentication:** Email-based registration, cryptographically secure 6-digit Redis HMAC OTP verification, short-lived JWT access tokens (15m), rotating refresh tokens (7d) with reuse detection, persistent `UserSession` tracking, and explicit CSRF protection.
- **Role-Based Access Control (RBAC):** Student, Content Manager (granular publishing permission), Admin, and Super Admin with strict API-level and object-level (IDOR-safe) authorization.
- **Dynamic Learning Content:** Database-driven Subjects (DSA, OOPS, Computer Networks, Operating Systems, DBMS, System Design), nested Topics/Subtopics, Learning Sheets, and safe external Resources (Problems, YouTube Videos, Docs, PDFs, Notes).
- **Concurrency-Safe Progress & 365-Day Heatmap:** Idempotent completion toggles (`select_for_update()`), anti-inflation `DailyActivity` counters using user timezone (default `Asia/Kolkata`), and Continue Learning tracking.
- **Dynamic Roadmaps:** Ordered multi-stage roadmaps that automatically reflect progress from linked subjects, topics, or learning sheets, plus manual completion for reflection/capstone steps.
- **Dual-Layer Production Rate Limiting:** Layer 1 Nginx IP/connection limiting + Layer 2 distributed Redis Lua sliding-window rate limiting with `Retry-After` and `X-RateLimit-*` headers.
- **Append-Only Audit Logging:** Explicit domain audit service capturing security, administrative, and payment events with automatic secret redaction and correlation IDs (`X-Request-ID`).
- **Dummy Payment Module (V1 Test-Only):** Free V1 platform with extensible `PaymentProvider` abstraction (`DummyPaymentProvider`), `Idempotency-Key`, atomic state machine, and duplicate-event protection (disabled in production by default).

## Quick Start (Docker Compose)

```bash
cp .env.example .env
docker-compose up -d --build
docker-compose run --rm backend python manage.py migrate
docker-compose run --rm backend python manage.py createsuperuser
docker-compose run --rm backend python manage.py seed_data
```

Access the application through Nginx at `http://localhost` (API docs at `http://localhost/api/v1/docs/` in development; Django Operations Admin at `http://localhost/django-admin/`).

## Documentation Index

- [Architecture Overview](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [REST API Documentation](docs/API_DOCUMENTATION.md)
- [Authentication & Session Security](docs/AUTHENTICATION.md)
- [Rate Limiting](docs/RATE_LIMITING.md)
- [Caching Strategy](docs/CACHING_STRATEGY.md)
- [Audit Logging](docs/AUDIT_LOGGING.md)
- [Dummy Payment Module](docs/PAYMENT_MODULE.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Security Hardening](docs/SECURITY.md)
- [Scaling Roadmap](docs/SCALING.md)
- [Backup & Recovery](docs/BACKUP_AND_RECOVERY.md)
- [Testing & Load Testing](docs/TESTING.md)
- [Implementation Status](docs/IMPLEMENTATION_STATUS.md)
