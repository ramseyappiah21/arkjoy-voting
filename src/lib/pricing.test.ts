import { describe, expect, it } from "vitest";
import {
  calculateVotePricing,
  isEventAcceptingNominations,
  isEventAcceptingVotes,
  resolveEventStatus,
  roundMoney,
} from "@/lib/pricing";

describe("calculateVotePricing", () => {
  it("multiplies unit price by quantity", () => {
    const result = calculateVotePricing({
      voteQuantity: 5,
      unitPrice: 1,
      commissionPercent: 30,
    });
    expect(result.totalAmount).toBe(5);
    expect(result.platformFee).toBe(1.5);
    expect(result.organizerAmount).toBe(3.5);
    expect(result.usedBulkPackage).toBe(false);
  });

  it("applies exact-match bulk packages only", () => {
    const result = calculateVotePricing({
      voteQuantity: 10,
      unitPrice: 1,
      commissionPercent: 30,
      bulkPackages: [{ vote_count: 10, price: 8 }],
    });
    expect(result.totalAmount).toBe(8);
    expect(result.usedBulkPackage).toBe(true);
    expect(result.platformFee).toBe(2.4);
    expect(result.organizerAmount).toBe(5.6);
  });

  it("ignores non-matching bulk packages", () => {
    const result = calculateVotePricing({
      voteQuantity: 11,
      unitPrice: 1,
      commissionPercent: 30,
      bulkPackages: [{ vote_count: 10, price: 8 }],
    });
    expect(result.totalAmount).toBe(11);
    expect(result.usedBulkPackage).toBe(false);
  });

  it("rejects invalid quantities", () => {
    expect(() =>
      calculateVotePricing({
        voteQuantity: 0,
        unitPrice: 1,
        commissionPercent: 30,
      }),
    ).toThrow();
  });
});

describe("roundMoney", () => {
  it("rounds to two decimals", () => {
    expect(roundMoney(1.236)).toBe(1.24);
    expect(roundMoney(2.5)).toBe(2.5);
  });
});

describe("event status helpers", () => {
  const now = new Date("2026-07-21T12:00:00Z");

  it("accepts live events within window", () => {
    expect(
      isEventAcceptingVotes({
        status: "live",
        startsAt: "2026-07-01T00:00:00Z",
        endsAt: "2026-08-01T00:00:00Z",
        now,
      }),
    ).toBe(true);
  });

  it("rejects suspended and ended", () => {
    expect(
      isEventAcceptingVotes({
        status: "suspended",
        startsAt: null,
        endsAt: null,
        now,
      }),
    ).toBe(false);
  });

  it("resolves scheduled vs live from dates", () => {
    expect(
      resolveEventStatus({
        status: "scheduled",
        startsAt: "2026-08-01T00:00:00Z",
        endsAt: "2026-09-01T00:00:00Z",
        now,
      }),
    ).toBe("scheduled");

    expect(
      resolveEventStatus({
        status: "scheduled",
        startsAt: "2026-07-01T00:00:00Z",
        endsAt: "2026-08-01T00:00:00Z",
        now,
      }),
    ).toBe("live");
  });

  it("rejects when organizer closed voting", () => {
    expect(
      isEventAcceptingVotes({
        status: "live",
        startsAt: "2026-07-01T00:00:00Z",
        endsAt: "2026-08-01T00:00:00Z",
        votingOpen: false,
        now,
      }),
    ).toBe(false);
  });

  it("rejects nominations when closed by organizer", () => {
    expect(
      isEventAcceptingNominations({
        status: "live",
        nominationsOpen: false,
      }),
    ).toBe(false);
    expect(
      isEventAcceptingNominations({
        status: "live",
        nominationsOpen: true,
      }),
    ).toBe(true);
  });
});
