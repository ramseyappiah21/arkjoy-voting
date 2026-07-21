import { describe, expect, it } from "vitest";
import { getEnv, resetEnvCache } from "@/lib/env";

/**
 * Live-mode integration checks.
 * Full Supabase/Paystack E2E requires real credentials and is run manually
 * against staging (see README production checklist).
 */
describe("production env gates", () => {
  it("allows mock mode outside Vercel production", () => {
    process.env.USE_MOCK_DATA = "true";
    delete process.env.VERCEL_ENV;
    delete process.env.ARKJOY_ENFORCE_LIVE;
    resetEnvCache();
    expect(getEnv().USE_MOCK_DATA).toBe(true);
  });

  it("requires live configuration when ARKJOY_ENFORCE_LIVE is set", () => {
    process.env.ARKJOY_ENFORCE_LIVE = "true";
    process.env.USE_MOCK_DATA = "true";
    resetEnvCache();
    expect(() => getEnv()).toThrow(/USE_MOCK_DATA=true is not allowed/);
    delete process.env.ARKJOY_ENFORCE_LIVE;
    process.env.USE_MOCK_DATA = "true";
    resetEnvCache();
  });
});
