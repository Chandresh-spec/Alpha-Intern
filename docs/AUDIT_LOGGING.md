# Audit Logging & Activity Tracking

Alpha Intern separates **Security & Administrative Audit Logs** (`apps/audit/`) from **Student Learning Activity** (`apps/progress/`) and **Structured Operational Logs** (`apps/common/logging.py`).

## Audit Architecture

- **Append-Only Enforcement:** `AuditLog.save()` rejects updates on existing rows (`PermissionDenied`), `AuditLog.delete()` raises `PermissionDenied`, and `AuditLogAdmin` disables add/change/delete permissions in Django Admin.
- **Explicit Service Calls:** Critical domain services (`apps/authentication/services.py`, `apps/learning/services.py`, `apps/accounts/services.py`, `apps/payments/services.py`) call `record_audit_event(...)` explicitly instead of relying solely on implicit Django signals.
- **Transactional Integrity:** Administrative mutations record audit entries inside the same `transaction.atomic()` block as the business change. Security failures (`LOGIN_FAILED`, `REFRESH_TOKEN_REUSE_DETECTED`) record audit events outside rolled-back blocks so failed attempts are always preserved.
- **Automatic Secret Redaction:** `sanitize_dict` redacts keys such as `password`, `otp`, `token`, `refresh`, `authorization`, `card_number`, and `cvv`.
- **Correlation IDs:** `CorrelationIDMiddleware` propagates `X-Request-ID` from Nginx through Django views, audit logs, and Celery tasks.
- **Retention & Privacy:** `enforce_audit_log_retention` Celery Beat task purges logs older than `AUDIT_LOG_RETENTION_DAYS` (default 365). `AUDIT_STORE_IP_ADDRESS` allows disabling IP storage if required by regional privacy policy.
