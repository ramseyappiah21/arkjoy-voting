import { NextRequest, NextResponse } from "next/server";
import { fulfillPayment, getPaymentByReference } from "@/lib/data";
import { getEnv } from "@/lib/env";

/** Dev-only helper that simulates a successful Paystack redirect. */
export async function GET(request: NextRequest) {
  const env = getEnv();
  if (!env.USE_MOCK_DATA) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const reference = request.nextUrl.searchParams.get("reference");
  if (!reference) {
    return NextResponse.json({ error: "Missing reference" }, { status: 400 });
  }

  const payment = await getPaymentByReference(reference);
  if (!payment) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }

  if (payment.status === "pending") {
    await fulfillPayment(reference);
  }

  return NextResponse.redirect(
    new URL(`/receipt/${reference}`, env.NEXT_PUBLIC_APP_URL),
  );
}
