import { z } from "zod";
import { getEnv } from "@/lib/env";
import {
  createCheckout,
  fulfillPayment,
  getOrganizerById,
  getPaymentByReference,
  markWebhookProcessed,
  recordWebhook,
  updatePaymentCheckout,
} from "@/lib/data";
import {
  createMockCheckout,
  initializeTransaction,
  verifyPaystackSignature,
  verifyTransaction,
} from "@/lib/paystack";
import { toPesewas } from "@/lib/utils";

const checkoutSchema = z.object({
  nomineeId: z.string().uuid(),
  voteQuantity: z.coerce.number().int().min(1).max(10_000),
  email: z.string().email().optional().or(z.literal("")),
});

export async function startCheckout(body: unknown) {
  const parsed = checkoutSchema.parse(body);
  const env = getEnv();
  const email =
    parsed.email && parsed.email.length > 0
      ? parsed.email
      : "voter@arkjoy.vote";

  const checkoutResult = await createCheckout({
    nomineeId: parsed.nomineeId,
    voteQuantity: parsed.voteQuantity,
    email,
  });
  const { payment, pricing } = checkoutResult;

  let checkout = createMockCheckout(
    payment.reference,
    env.NEXT_PUBLIC_APP_URL,
  );

  if (!env.USE_MOCK_DATA) {
    const organizerFromCheckout =
      "organizer" in checkoutResult
        ? (checkoutResult as { organizer?: Awaited<ReturnType<typeof getOrganizerById>> })
            .organizer
        : null;
    const organizer =
      organizerFromCheckout ?? (await getOrganizerById(payment.organizer_id));

    if (!organizer?.paystack_subaccount_code || !organizer.is_verified) {
      throw new Error(
        "This contest is not ready to accept payments. Organizer settlement is not configured.",
      );
    }

    checkout = await initializeTransaction({
      email,
      amountCedis: pricing.totalAmount,
      reference: payment.reference,
      callbackUrl: `${env.NEXT_PUBLIC_APP_URL}/receipt/${payment.reference}`,
      subaccountCode: organizer.paystack_subaccount_code,
      transactionCharge: pricing.platformFee,
      metadata: {
        payment_id: payment.id,
        nominee_id: payment.nominee_id,
        vote_quantity: payment.vote_quantity,
      },
    });
  }

  await updatePaymentCheckout(payment.reference, {
    paystack_access_code: checkout.access_code,
    paystack_authorization_url: checkout.authorization_url,
  });

  return {
    reference: payment.reference,
    authorizationUrl: checkout.authorization_url,
    totalAmount: pricing.totalAmount,
    voteQuantity: pricing.voteQuantity,
  };
}

export async function processPaystackWebhook(
  rawBody: string,
  signature: string | null,
) {
  const env = getEnv();

  // Production never skips signature verification.
  const signatureValid = env.USE_MOCK_DATA
    ? true
    : verifyPaystackSignature(rawBody, signature);

  const payload = JSON.parse(rawBody) as {
    event: string;
    data?: {
      reference?: string;
      status?: string;
      amount?: number;
      currency?: string;
    };
  };

  const reference = payload.data?.reference ?? null;
  const webhook = await recordWebhook({
    eventType: payload.event,
    reference,
    payload: payload as unknown as Record<string, unknown>,
    signatureValid,
  });

  if (!signatureValid) {
    await markWebhookProcessed(webhook.id, "Invalid signature");
    return { ok: false, error: "Invalid signature" };
  }

  if (payload.event !== "charge.success" || !reference) {
    await markWebhookProcessed(webhook.id);
    return { ok: true, skipped: true };
  }

  try {
    const payment = await getPaymentByReference(reference);
    if (!payment) {
      throw new Error("Unknown payment reference");
    }

    if (!env.USE_MOCK_DATA) {
      const verified = await verifyTransaction(reference);
      if (verified.status !== "success") {
        throw new Error(`Transaction not successful: ${verified.status}`);
      }
      if (verified.currency !== "GHS") {
        throw new Error("Unexpected currency");
      }
      if (verified.amount !== toPesewas(Number(payment.total_amount))) {
        throw new Error("Amount mismatch");
      }
    } else if (payload.data?.amount != null) {
      if (payload.data.amount !== toPesewas(Number(payment.total_amount))) {
        throw new Error("Amount mismatch");
      }
    }

    const result = await fulfillPayment(reference);
    await markWebhookProcessed(webhook.id);
    return { ok: true, result };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook failed";
    await markWebhookProcessed(webhook.id, message);
    return { ok: false, error: message };
  }
}

/** Receipt backup: verify with Paystack and fulfill if webhook was delayed. */
export async function reconcilePaymentReference(reference: string) {
  const env = getEnv();
  const payment = await getPaymentByReference(reference);
  if (!payment) return null;
  if (payment.status === "success") return payment;

  if (env.USE_MOCK_DATA || !env.PAYSTACK_SECRET_KEY) {
    return payment;
  }

  if (payment.status !== "pending") return payment;

  const verified = await verifyTransaction(reference);
  if (verified.status !== "success") return payment;
  if (verified.currency !== "GHS") {
    throw new Error("Unexpected currency");
  }
  if (verified.amount !== toPesewas(Number(payment.total_amount))) {
    throw new Error("Amount mismatch");
  }

  await fulfillPayment(reference);
  return getPaymentByReference(reference);
}
