import { jsonError, jsonOk } from "@/lib/api";
import { processPaystackWebhook } from "@/lib/payments/service";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");

  try {
    const result = await processPaystackWebhook(rawBody, signature);
    if (!result.ok && result.error === "Invalid signature") {
      return jsonError("Invalid signature", 401);
    }
    // Return 5xx so Paystack retries on fulfillment / verify failures.
    if (!result.ok) {
      return jsonError(result.error ?? "Webhook processing failed", 500);
    }
    return jsonOk(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook error";
    return jsonError(message, 500);
  }
}
