import { createHmac } from "crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { resetEnvCache } from "@/lib/env";
import {
  createCheckout,
  fulfillPayment,
  getPaymentByReference,
  getStore,
  resetStore,
} from "@/lib/mock/store";
import { processPaystackWebhook } from "@/lib/payments/service";
import { toPesewas } from "@/lib/utils";

describe("payment fulfillment", () => {
  beforeEach(() => {
    resetStore();
    process.env.USE_MOCK_DATA = "true";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    delete process.env.PAYSTACK_SECRET_KEY;
    resetEnvCache();
  });

  it("creates checkout with server-side totals", () => {
    const nominee = getStore().nominees[0];
    const { payment, pricing } = createCheckout({
      nomineeId: nominee.id,
      voteQuantity: 10,
      email: "fan@example.com",
    });
    expect(payment.total_amount).toBe(pricing.totalAmount);
    expect(payment.status).toBe("pending");
    expect(payment.reference.startsWith("AJV_")).toBe(true);
  });

  it("fulfills votes idempotently", () => {
    const nominee = getStore().nominees[0];
    const before = nominee.vote_count;
    const { payment } = createCheckout({
      nomineeId: nominee.id,
      voteQuantity: 3,
    });

    const first = fulfillPayment(payment.reference);
    const second = fulfillPayment(payment.reference);

    expect(first.idempotent).toBe(false);
    expect(second.idempotent).toBe(true);
    expect(getStore().nominees.find((n) => n.id === nominee.id)?.vote_count).toBe(
      before + 3,
    );
    expect(
      getStore().votes.filter((v) => v.payment_reference === payment.reference),
    ).toHaveLength(1);
  });

  it("processes webhook with amount verification", async () => {
    const nominee = getStore().nominees[0];
    const { payment } = createCheckout({
      nomineeId: nominee.id,
      voteQuantity: 2,
    });

    const payload = {
      event: "charge.success",
      data: {
        reference: payment.reference,
        status: "success",
        amount: toPesewas(payment.total_amount),
        currency: "GHS",
      },
    };

    const result = await processPaystackWebhook(JSON.stringify(payload), "mock");
    expect(result.ok).toBe(true);
    expect(getPaymentByReference(payment.reference)?.status).toBe("success");
  });

  it("rejects amount mismatches on webhook", async () => {
    const nominee = getStore().nominees[0];
    const { payment } = createCheckout({
      nomineeId: nominee.id,
      voteQuantity: 2,
    });

    const payload = {
      event: "charge.success",
      data: {
        reference: payment.reference,
        status: "success",
        amount: 1,
        currency: "GHS",
      },
    };

    const result = await processPaystackWebhook(JSON.stringify(payload), "mock");
    expect(result.ok).toBe(false);
    expect(getPaymentByReference(payment.reference)?.status).toBe("pending");
  });
});

describe("paystack signature helper", () => {
  it("verifies hmac sha512", async () => {
    process.env.PAYSTACK_SECRET_KEY = "sk_test_secret";
    process.env.PAYSTACK_WEBHOOK_SECRET = "sk_test_secret";
    process.env.USE_MOCK_DATA = "false";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    resetEnvCache();
    const { verifyPaystackSignature } = await import("@/lib/paystack");
    const body = '{"event":"charge.success"}';
    const signature = createHmac("sha512", "sk_test_secret")
      .update(body)
      .digest("hex");
    expect(verifyPaystackSignature(body, signature)).toBe(true);
    expect(verifyPaystackSignature(body, "bad")).toBe(false);
  });
});
