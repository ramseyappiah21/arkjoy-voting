import { NextResponse } from "next/server";
import { consumeRateLimit } from "@/lib/data";
import { getEnv } from "@/lib/env";

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, data }, init);
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

const rateMap = new Map<string, { count: number; reset: number }>();

/** In-process limiter (used for mock / single-instance). */
function memoryRateLimit(key: string, limit = 30, windowMs = 60_000) {
  const now = Date.now();
  const entry = rateMap.get(key);
  if (!entry || entry.reset < now) {
    rateMap.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}

/**
 * Durable when USE_MOCK_DATA=false (Supabase-backed).
 * Falls back to in-memory for local mock mode.
 */
export async function rateLimit(key: string, limit = 30, windowMs = 60_000) {
  const env = getEnv();
  if (env.USE_MOCK_DATA) {
    return memoryRateLimit(key, limit, windowMs);
  }
  try {
    return await consumeRateLimit(key, limit, windowMs);
  } catch {
    return memoryRateLimit(key, limit, windowMs);
  }
}
