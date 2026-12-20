# Scaling Roadmap & Benchmarking

Alpha Intern is engineered as a stateless modular monolith so replicas scale cleanly without premature distributed complexity.

## Staged Scaling Path

1. **Stage 1 — Single Linux Server (Docker Compose):**
   Single VPS / EC2 instance running Nginx, Next.js, Gunicorn backend, PostgreSQL 16, 3 isolated Redis instances, Celery worker, and Celery beat.
2. **Stage 2 — Managed Data Layer:**
   Separate application servers from managed PostgreSQL (e.g., AWS RDS) and managed Redis (e.g., ElastiCache) while keeping `redis_cache` separate from durable `redis_security` and `redis_broker`.
3. **Stage 3 — Horizontal Replicas & Connection Pooling:**
   Scale stateless `backend`, `frontend`, and `celery_worker` replicas behind load balancers (no fixed `container_name` on scalable services). Introduce **PgBouncer** transaction pooling in front of PostgreSQL.
4. **Stage 4 — Read Replicas, Partitioning & Selective Extraction:**
   Route read-heavy progress/catalog queries to PostgreSQL read replicas, place static/public assets behind a CDN, partition large time-series tables (`AuditLog`, `LearningActivity`) by month/year, and selectively extract high-load modules if justified by measured bottlenecks.

## Load Testing with Locust

```bash
locust -f load-tests/locustfile.py --host=http://localhost
```

Benchmark targets: concurrent logins, dashboard reads, subject/sheet reads, progress updates, Redis Lua rate limiting, and idempotent dummy payments. Report measured throughput (RPS), p95 latency, HTTP 429 rates, and error percentages before claiming capacity numbers.
