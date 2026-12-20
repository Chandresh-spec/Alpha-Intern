# PostgreSQL Database Schema

PostgreSQL 16 is the single authoritative store for all persistent business data. All public-facing entities use UUID primary keys and UTC timezone-aware timestamps.

## Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ UserSession : owns
    UserSession ||--o{ RotatedRefreshToken : tracks
    User ||--o{ ResourceProgress : records
    User ||--o{ LearningActivity : logs
    User ||--o{ DailyActivity : aggregates
    User ||--o{ RoadmapStepProgress : completes
    User ||--o{ PaymentOrder : initiates
    User ||--o{ AuditLog : performs

    Subject ||--o{ Topic : contains
    Topic ||--o{ Topic : subtopics
    Topic ||--o{ LearningSheet : has
    LearningSheet ||--o{ Resource : includes
    Resource ||--o{ ResourceProgress : tracked_by

    Roadmap ||--o{ RoadmapStep : stages
    Subject ||--o{ RoadmapStep : linked_subject
    Topic ||--o{ RoadmapStep : linked_topic
    LearningSheet ||--o{ RoadmapStep : linked_sheet
    RoadmapStep ||--o{ RoadmapStepProgress : manual_progress

    PaymentOrder ||--o{ PaymentTransaction : has
    PaymentOrder ||--o{ PaymentEvent : processes
```

## Key Constraints & Indexes

- `User(email)` unique index (normalized lowercase email).
- `User(role, account_status)` and `User(is_email_verified, account_status)`.
- `Topic`: unique `(subject, slug)`, index `(subject, status, display_order)`. Self-referential `parent` validated against cycles and cross-subject parentage.
- `ResourceProgress`: unique `(user, resource)` preventing duplicate progress records under concurrent requests; indexes `(user, is_completed)` and `(user, last_accessed_at)`.
- `DailyActivity`: unique `(user, activity_date)` with atomic `F()` counter increments.
- `RoadmapStep`: check constraint `chk_roadmap_step_at_most_one_target` enforcing at most one of `linked_subject`, `linked_topic`, or `linked_learning_sheet`.
- `PaymentOrder`: unique `(user, idempotency_key)` and non-negative `amount >= 0` check constraint.
- `AuditLog`: append-only enforcement (`save()` rejects updates, `delete()` raises `PermissionDenied`); cursor-paginated indexes on `(actor, created_at)` and `(action, created_at)`.
