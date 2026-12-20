import { apiRequest } from "@/lib/api-client";
import type { PaymentOrderItem } from "@/types/api";

export const paymentService = {
  listOrders: () => apiRequest<{ results: PaymentOrderItem[] }>("/payments/orders/"),

  createOrder: (plan_code: "V1_DUMMY_FREE" | "V1_DUMMY_SUPPORTER", idempotencyKey: string) =>
    apiRequest<PaymentOrderItem>("/payments/orders/", {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ plan_code, idempotency_key: idempotencyKey }),
    }),

  simulateDummyPayment: (
    orderId: string,
    scenario: "SUCCESS" | "FAILED" | "CANCELLED" | "REFUNDED",
    provider_event_id?: string
  ) =>
    apiRequest<PaymentOrderItem & { duplicate_event: boolean }>(
      `/payments/dummy/${orderId}/simulate/`,
      {
        method: "POST",
        body: JSON.stringify({ scenario, provider_event_id }),
      }
    ),
};
