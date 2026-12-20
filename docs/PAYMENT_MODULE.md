# Dummy Payment Module (V1 Test-Only)

Alpha Intern V1 is **100% free** with zero paid content gates or real payment gateway credentials. The `payments` app implements an extensible `PaymentProvider` abstraction (`DummyPaymentProvider` only in V1) to validate idempotency, state transitions, and audit logging.

## Payment State Machine

```mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> PENDING : initiate_order()
    PENDING --> SUCCESS : simulate(SUCCESS)
    PENDING --> FAILED : simulate(FAILED)
    PENDING --> CANCELLED : simulate(CANCELLED)
    SUCCESS --> REFUNDED : simulate(REFUNDED)
    FAILED --> [*]
    CANCELLED --> [*]
    REFUNDED --> [*]
```

## Security & Integrity Controls
- **Production Gating:** `DUMMY_PAYMENTS_ENABLED=False` in `config/settings/production.py` disables dummy checkout and simulation endpoints by default.
- **Server-Authoritative Amounts:** `SERVER_PLAN_CATALOG` determines `Decimal` amounts server-side; client requests cannot dictate arbitrary prices.
- **Idempotency:** Unique database constraint `(user, idempotency_key)` ensures duplicate `POST /api/v1/payments/orders/` requests return the existing order without creating duplicate charges.
- **Duplicate Event Protection:** `PaymentEvent.provider_event_id` is uniquely constrained and checked under `select_for_update()`.
- **No Sensitive Card/UPI Storage:** Never collects card numbers, CVVs, or UPI credentials.
