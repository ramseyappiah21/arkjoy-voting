export interface BulkPackageInput {
  vote_count: number;
  price: number;
}

export interface PricingResult {
  voteQuantity: number;
  unitPrice: number;
  totalAmount: number;
  usedBulkPackage: boolean;
  platformFee: number;
  organizerAmount: number;
}

/**
 * Server-side pricing. Never trust client-calculated totals.
 * Bulk packages match exact vote quantities only (XcelVote-style).
 */
export function calculateVotePricing(params: {
  voteQuantity: number;
  unitPrice: number;
  commissionPercent: number;
  bulkPackages?: BulkPackageInput[];
}): PricingResult {
  const { voteQuantity, unitPrice, commissionPercent, bulkPackages = [] } =
    params;

  if (!Number.isInteger(voteQuantity) || voteQuantity < 1) {
    throw new Error("Vote quantity must be a positive integer");
  }
  if (unitPrice < 0) {
    throw new Error("Unit price cannot be negative");
  }
  if (commissionPercent < 0 || commissionPercent > 100) {
    throw new Error("Commission percent must be between 0 and 100");
  }

  const bulk = bulkPackages.find((p) => p.vote_count === voteQuantity);
  const totalAmount = bulk
    ? roundMoney(bulk.price)
    : roundMoney(voteQuantity * unitPrice);

  const platformFee = roundMoney((totalAmount * commissionPercent) / 100);
  const organizerAmount = roundMoney(totalAmount - platformFee);

  return {
    voteQuantity,
    unitPrice,
    totalAmount,
    usedBulkPackage: Boolean(bulk),
    platformFee,
    organizerAmount,
  };
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function isEventAcceptingVotes(params: {
  status: string;
  startsAt: string | null;
  endsAt: string | null;
  votingOpen?: boolean;
  now?: Date;
}): boolean {
  const now = params.now ?? new Date();
  if (params.votingOpen === false) {
    return false;
  }
  if (params.status === "suspended" || params.status === "draft") {
    return false;
  }
  if (params.status === "ended") {
    return false;
  }
  if (params.startsAt && new Date(params.startsAt) > now) {
    return false;
  }
  if (params.endsAt && new Date(params.endsAt) < now) {
    return false;
  }
  return params.status === "live" || params.status === "scheduled";
}

export function isEventAcceptingNominations(params: {
  status: string;
  nominationsOpen?: boolean;
}): boolean {
  if (params.nominationsOpen === false) return false;
  if (
    params.status === "draft" ||
    params.status === "suspended" ||
    params.status === "ended"
  ) {
    return false;
  }
  return params.status === "live" || params.status === "scheduled";
}

export function resolveEventStatus(params: {
  status: string;
  startsAt: string | null;
  endsAt: string | null;
  now?: Date;
}): string {
  if (params.status === "suspended" || params.status === "draft") {
    return params.status;
  }
  const now = params.now ?? new Date();
  if (params.endsAt && new Date(params.endsAt) < now) {
    return "ended";
  }
  if (params.startsAt && new Date(params.startsAt) > now) {
    return "scheduled";
  }
  if (params.status === "live" || params.status === "scheduled") {
    return "live";
  }
  return params.status;
}
