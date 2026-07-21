import { createHmac, timingSafeEqual } from "crypto";
import { getEnv } from "@/lib/env";
import { toPesewas } from "@/lib/utils";

const PAYSTACK_BASE = "https://api.paystack.co";

export interface InitializeTransactionInput {
  email: string;
  amountCedis: number;
  reference: string;
  callbackUrl: string;
  subaccountCode?: string | null;
  transactionCharge?: number;
  metadata?: Record<string, unknown>;
}

export interface InitializeTransactionResult {
  authorization_url: string;
  access_code: string;
  reference: string;
}

export interface CreateSubaccountInput {
  businessName: string;
  settlementBank: string;
  accountNumber: string;
  percentageCharge: number;
}

async function paystackFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const env = getEnv();
  if (!env.PAYSTACK_SECRET_KEY) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured");
  }

  const response = await fetch(`${PAYSTACK_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const body = (await response.json()) as {
    status: boolean;
    message: string;
    data: T;
  };

  if (!response.ok || !body.status) {
    throw new Error(body.message || `Paystack request failed: ${path}`);
  }

  return body.data;
}

export async function initializeTransaction(
  input: InitializeTransactionInput,
): Promise<InitializeTransactionResult> {
  const payload: Record<string, unknown> = {
    email: input.email,
    amount: toPesewas(input.amountCedis),
    reference: input.reference,
    callback_url: input.callbackUrl,
    currency: "GHS",
    metadata: input.metadata ?? {},
  };

  if (input.subaccountCode) {
    payload.subaccount = input.subaccountCode;
    // bearer_type default: account (platform) pays transaction fee
    // transaction_charge in pesewas is the platform's share kept
    if (typeof input.transactionCharge === "number") {
      payload.transaction_charge = toPesewas(input.transactionCharge);
    }
  }

  return paystackFetch<InitializeTransactionResult>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function verifyTransaction(reference: string) {
  return paystackFetch<{
    status: string;
    reference: string;
    amount: number;
    currency: string;
    paid_at: string | null;
    customer: { email: string };
    metadata: Record<string, unknown>;
  }>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

export async function createSubaccount(input: CreateSubaccountInput) {
  return paystackFetch<{
    subaccount_code: string;
    business_name: string;
    settlement_bank: string;
    account_number: string;
  }>("/subaccount", {
    method: "POST",
    body: JSON.stringify({
      business_name: input.businessName,
      settlement_bank: input.settlementBank,
      account_number: input.accountNumber,
      percentage_charge: input.percentageCharge,
    }),
  });
}

export function verifyPaystackSignature(
  rawBody: string,
  signature: string | null,
): boolean {
  const env = getEnv();
  const secret = env.PAYSTACK_WEBHOOK_SECRET || env.PAYSTACK_SECRET_KEY;
  if (!secret || !signature) return false;

  const hash = createHmac("sha512", secret).update(rawBody).digest("hex");
  try {
    const a = Buffer.from(hash);
    const b = Buffer.from(signature);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/** Mock checkout URL for local development without Paystack keys. */
export function createMockCheckout(reference: string, appUrl: string) {
  return {
    authorization_url: `${appUrl}/api/payments/mock-complete?reference=${encodeURIComponent(reference)}`,
    access_code: `mock_${reference}`,
    reference,
  };
}
