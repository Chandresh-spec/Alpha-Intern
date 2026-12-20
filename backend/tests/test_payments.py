"""Tests for dummy payment idempotency, state transitions, ownership, and production gating."""

import pytest

from apps.payments.models import PaymentOrder, PaymentStatus


@pytest.mark.django_db
def test_payment_idempotency_and_duplicate_event_protection(api_client, make_user):
    u1 = make_user(email="pay1@example.com")
    u2 = make_user(email="pay2@example.com")

    api_client.force_authenticate(user=u1)
    # Create order with Idempotency-Key
    r1 = api_client.post(
        "/api/v1/payments/orders/",
        {"plan_code": "V1_DUMMY_SUPPORTER"},
        HTTP_IDEMPOTENCY_KEY="idem-key-001",
        format="json",
    )
    assert r1.status_code == 201
    order_id = r1.data["id"]
    assert r1.data["amount"] == "499.00"
    assert r1.data["is_test_payment"] is True

    # Repeat identical request returns existing order (200) without duplicate
    r2 = api_client.post(
        "/api/v1/payments/orders/",
        {"plan_code": "V1_DUMMY_SUPPORTER"},
        HTTP_IDEMPOTENCY_KEY="idem-key-001",
        format="json",
    )
    assert r2.status_code == 200
    assert r2.data["id"] == order_id
    assert PaymentOrder.objects.filter(user=u1).count() == 1

    # Another user cannot inspect or simulate u1's order (IDOR protection)
    api_client.force_authenticate(user=u2)
    assert api_client.get(f"/api/v1/payments/orders/{order_id}/").status_code == 403
    assert (
        api_client.post(
            f"/api/v1/payments/dummy/{order_id}/simulate/",
            {"scenario": "SUCCESS"},
            format="json",
        ).status_code
        == 403
    )

    # u1 simulates SUCCESS with explicit provider_event_id
    api_client.force_authenticate(user=u1)
    sim1 = api_client.post(
        f"/api/v1/payments/dummy/{order_id}/simulate/",
        {"scenario": "SUCCESS", "provider_event_id": "evt_unique_123"},
        format="json",
    )
    assert sim1.status_code == 200
    assert sim1.data["status"] == PaymentStatus.SUCCESS
    assert sim1.data["duplicate_event"] is False

    # Duplicate event ignored safely
    sim_dup = api_client.post(
        f"/api/v1/payments/dummy/{order_id}/simulate/",
        {"scenario": "SUCCESS", "provider_event_id": "evt_unique_123"},
        format="json",
    )
    assert sim_dup.status_code == 200
    assert sim_dup.data["duplicate_event"] is True

    # Invalid transition (SUCCESS -> FAILED) rejected
    bad_transition = api_client.post(
        f"/api/v1/payments/dummy/{order_id}/simulate/",
        {"scenario": "FAILED"},
        format="json",
    )
    assert bad_transition.status_code == 400


@pytest.mark.django_db
def test_dummy_payments_disabled_when_setting_false(api_client, make_user, settings):
    settings.DUMMY_PAYMENTS_ENABLED = False
    u1 = make_user(email="prodpay@example.com")
    api_client.force_authenticate(user=u1)
    res = api_client.post(
        "/api/v1/payments/orders/",
        {"plan_code": "V1_DUMMY_SUPPORTER"},
        HTTP_IDEMPOTENCY_KEY="idem-prod-001",
        format="json",
    )
    assert res.status_code == 403
