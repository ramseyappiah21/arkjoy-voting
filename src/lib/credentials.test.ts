import { describe, expect, it } from "vitest";
import {
  generateAccessPin,
  generateEventCode,
  hashPin,
  verifyPin,
} from "@/lib/credentials";

describe("event credentials", () => {
  it("generates readable event codes without ambiguous characters", () => {
    const code = generateEventCode("Scholars Excellence Awards");
    expect(code).toMatch(/^[A-Z]{3}\d{2}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/);
    expect(code).not.toMatch(/[01OIL]/);
  });

  it("hashes and verifies pins", async () => {
    const pin = generateAccessPin();
    expect(pin).toHaveLength(6);
    const hash = await hashPin(pin);
    expect(hash).not.toBe(pin);
    expect(await verifyPin(pin, hash)).toBe(true);
    expect(await verifyPin("000000", hash)).toBe(false);
  });
});
