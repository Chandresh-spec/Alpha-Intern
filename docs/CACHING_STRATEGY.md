# Caching Strategy

Alpha Intern isolates evictable application cache (`redis_cache` with `allkeys-lru`) from durable security state (`redis_security`) and background task queues (`redis_broker`).

## Cache Invalidation Flow

```mermaid
flowchart LR
    Admin["Admin / Content Manager Mutation"] --> Tx["PostgreSQL transaction.atomic()"]
    Tx --> Commit["DB Commit Succeeds"]
    Commit --> OnCommit["transaction.on_commit()"]
    OnCommit --> Del["delete_many() Versioned Keys"]
    Del --> NextRead["Next Read: Cache Miss -> Lock -> DB -> Set with Jitter"]
```

## Versioned Keys & TTLs

| Data | Key Pattern | Base TTL | Privacy Scope |
|---|---|---|---|
| Published Subjects | `alpha:v1:cache:subjects` | 15m | Public catalog |
| Subject Topics | `alpha:v1:cache:subject:{id}:topics` | 10m | Public catalog |
| Learning Sheet | `alpha:v1:cache:sheet:{id}` | 10m | Public catalog |
| Published Roadmaps | `alpha:v1:cache:roadmaps` | 15m | Public catalog |
| Student Dashboard | `alpha:v1:cache:user:{user_id}:dashboard` | 60s | Private per-user |
| Student Progress | `alpha:v1:cache:user:{user_id}:progress` | 60s | Private per-user |
| Platform Statistics | `alpha:v1:cache:platform:statistics` | 5m | Admin-only |

## Safeguards
- **TTL Jitter:** ±10% randomized jitter prevents synchronized expiration.
- **Stampede Protection:** Short-lived single-flight cache lock (`lock:{key}`) coordinates concurrent cache misses.
- **Graceful DB Fallback:** `IGNORE_EXCEPTIONS=True` and explicit `try/except` in `cache_get_or_set` fall back cleanly to PostgreSQL if `redis_cache` is unavailable.
- **No `KEYS` in Production:** Invalidation targets explicit deterministic keys without scanning.
