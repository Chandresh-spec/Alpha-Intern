"""Payment provider abstraction and V1 DummyPaymentProvider."""

import uuid
from abc import ABC, abstractmethod
from dataclasses import dataclass
from decimal import Decimal


@dataclass(frozen=True)
class ProviderOrderResult:
    provider_name: str
    provider_reference: str
    status: str


class PaymentProvider(ABC):
    """Abstract payment provider interface for dependency inversion."""

    name: str = "BASE"

    @abstractmethod
    def initiate_order(
        self, *, order_id: str, amount: Decimal, currency: str
    ) -> ProviderOrderResult:
        raise NotImplementedError

    @abstractmethod
    def simulate_outcome(self, *, order_id: str, outcome: str) -> ProviderOrderResult:
        raise NotImplementedError


class DummyPaymentProvider(PaymentProvider):
    """V1 test-only payment provider. Never processes real funds or card credentials."""

    name = "DUMMY"

    def initiate_order(
        self, *, order_id: str, amount: Decimal, currency: str
    ) -> ProviderOrderResult:
        return ProviderOrderResult(
            provider_name=self.name,
            provider_reference=f"dummy_tx_{uuid.uuid4().hex[:16]}",
            status="PENDING",
        )

    def simulate_outcome(self, *, order_id: str, outcome: str) -> ProviderOrderResult:
        return ProviderOrderResult(
            provider_name=self.name,
            provider_reference=f"dummy_sim_{uuid.uuid4().hex[:16]}",
            status=outcome,
        )


def get_payment_provider(provider_name: str = "DUMMY") -> PaymentProvider:
    if provider_name == "DUMMY":
        return DummyPaymentProvider()
    raise ValueError(f"Payment provider '{provider_name}' is not enabled in Alpha Intern V1.")
