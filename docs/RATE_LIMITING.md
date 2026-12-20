# Production Rate Limiting

Alpha Intern enforces a **two-layer rate limiting architecture** to protect against credential stuffing, OTP abuse, scraping, and burst traffic.

## Rate Limiting Flow

```mermaid
flowchart TD
    Req["Incoming Request"] --> Nginx["Layer 1: Nginx IP & Connection Limit"]
    Nginx -->|"Exceeded"| R429N["HTTP 429 Too Many Requests"]
    Nginx -->|"Allowed"| Django["Layer 2: Django + Security Redis Lua"]
    Django -->|"Sliding Window Check"| Lua{"count < limit?"}
    Lua -->|"No"| R429D["HTTP 429 + Retry-After + X-RateLimit-*"]
    Lua -->|"Yes"| App["Execute API Handler"]
```

## Layer 1: Nginx
- `limit_req_zone $binary_remote_addr zone=auth_strict:10m rate=2r/s;` (applied to `/api/v1/auth/(login|register|verify-email|resend-otp|forgot-password|reset-password)/`)
- `limit_req_zone $binary_remote_addr zone=api_general:10m rate=10r/s;`
- `limit_conn_zone $binary_remote_addr zone=conn_per_ip:10m;` (`limit_conn conn_per_ip 50;`)
- `set_real_ip_from` strictly trusts internal proxy CIDRs only; spoofed `X-Forwarded-For` headers from untrusted clients are ignored.

## Layer 2: Django + Redis Lua Sliding Window
Executed atomically in `redis_security` (`noeviction` + AOF) via `apps/common/rate_limiter.py`:

| Scope | Default Limit | Key Identifier |
|---|---|---|
| `anon_api` | 60 / minute | Client IP |
| `auth_api` | 300 / minute | User ID |
| `login_account` | 5 / minute | Normalized email |
| `login_ip` | 30 / minute | Client IP |
| `register_ip` | 5 / hour | Client IP |
| `otp_resend` | 1 / minute | Normalized email |
| `otp_send` | 5 / hour | Normalized email |
| `password_reset` | 3 / hour | Normalized email |
| `token_refresh` | 20 / minute | Session ID |
| `progress_update` | 60 / minute | User ID |
| `payment_create` | 5 / minute | User ID |

When `redis_security` is unavailable, strict security scopes fail securely with HTTP `503`.
