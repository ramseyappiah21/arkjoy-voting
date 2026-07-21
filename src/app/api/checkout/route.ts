import { jsonError, jsonOk, rateLimit } from "@/lib/api";
import { startCheckout } from "@/lib/payments/service";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (!(await rateLimit(`checkout:${ip}`, 20, 60_000))) {
    return jsonError("Too many checkout attempts. Try again shortly.", 429);
  }

  try {
    const body = await request.json();
    const result = await startCheckout(body);
    return jsonOk(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkout failed";
    return jsonError(message, 400);
  }
}
