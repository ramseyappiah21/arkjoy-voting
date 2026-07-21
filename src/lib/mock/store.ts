import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import type {
  BulkPackage,
  Category,
  ContestEvent,
  Nominee,
  Organizer,
  PaymentAttempt,
  Profile,
  SettlementRecord,
  VoteAllocation,
  WebhookEvent,
} from "@/types/database";
import {
  generateAccessPin,
  generateEventCode,
  hashPin,
  verifyPin,
} from "@/lib/credentials";
import { DEMO_EVENT_CODE, DEMO_EVENT_PIN } from "@/lib/demo-credentials";
import { calculateVotePricing, isEventAcceptingVotes, isEventAcceptingNominations } from "@/lib/pricing";
import { slugify } from "@/lib/utils";

export { DEMO_EVENT_CODE, DEMO_EVENT_PIN };

type Nomination = {
  id: string;
  event_id: string;
  category_id: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  bio: string | null;
  photo_url: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

type AuditEntry = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

type Store = {
  profiles: Profile[];
  organizers: Organizer[];
  events: ContestEvent[];
  categories: Category[];
  nominees: Nominee[];
  bulkPackages: BulkPackage[];
  payments: PaymentAttempt[];
  webhooks: WebhookEvent[];
  votes: VoteAllocation[];
  settlements: SettlementRecord[];
  nominations: Nomination[];
  sessions: Map<string, string>; // token -> profile id (admin)
  eventSessions: Map<string, string>; // token -> event id (organizer)
  auditLogs: AuditEntry[];
  defaultCommission: number;
};

const globalForStore = globalThis as unknown as { __arkjoyStore?: Store };

function nowIso() {
  return new Date().toISOString();
}

function seed(): Store {
  const adminId = "11111111-1111-4111-8111-111111111111";
  const organizerUserId = "22222222-2222-4222-8222-222222222222";
  const organizerId = "33333333-3333-4333-8333-333333333333";
  const eventId = "44444444-4444-4444-8444-444444444444";
  const categoryId = "55555555-5555-4555-8555-555555555555";
  const category2Id = "66666666-6666-4666-8666-666666666666";
  const nominee1 = "77777777-7777-4777-8777-777777777777";
  const nominee2 = "88888888-8888-4888-8888-888888888888";
  const nominee3 = "99999999-9999-4999-8999-999999999999";
  const t = nowIso();

  const profiles: Profile[] = [
    {
      id: adminId,
      email: "admin@arkjoy.vote",
      full_name: "ArkJoy Admin",
      role: "admin",
      created_at: t,
      updated_at: t,
    },
    {
      id: organizerUserId,
      email: "organizer@arkjoy.vote",
      full_name: "Ama Mensah",
      role: "organizer",
      created_at: t,
      updated_at: t,
    },
  ];

  const organizers: Organizer[] = [
    {
      id: organizerId,
      user_id: organizerUserId,
      business_name: "Gold Coast Awards",
      phone: "+233201234567",
      paystack_subaccount_code: "ACCT_mock_goldcoast",
      paystack_business_name: "Gold Coast Awards",
      settlement_bank: "MTN",
      settlement_account_number: "0241234567",
      is_verified: true,
      created_at: t,
      updated_at: t,
    },
  ];

  const events: ContestEvent[] = [
    {
      id: eventId,
      organizer_id: organizerId,
      title: "Scholars Excellence Awards 2026",
      slug: "scholars-excellence-awards-2026",
      description:
        "Celebrate outstanding student leaders across creative and academic categories. Cast paid votes for your favourite nominees.",
      banner_url: null,
      status: "live",
      starts_at: new Date(Date.now() - 86400000).toISOString(),
      ends_at: new Date(Date.now() + 30 * 86400000).toISOString(),
      show_live_results: true,
      nominations_open: true,
      voting_open: true,
      platform_commission_percent: 30,
      public_event_code: DEMO_EVENT_CODE,
      access_pin_hash: bcrypt.hashSync(DEMO_EVENT_PIN, 10),
      last_login_at: null,
      deleted_at: null,
      created_at: t,
      updated_at: t,
    },
  ];

  const categories: Category[] = [
    {
      id: categoryId,
      event_id: eventId,
      name: "Best Artist / Rapper",
      slug: "best-artist-rapper",
      code: "BAR",
      price_per_vote: 1,
      sort_order: 1,
      created_at: t,
      updated_at: t,
    },
    {
      id: category2Id,
      event_id: eventId,
      name: "Best Campus Influencer",
      slug: "best-campus-influencer",
      code: "BCI",
      price_per_vote: 1,
      sort_order: 2,
      created_at: t,
      updated_at: t,
    },
  ];

  const nominees: Nominee[] = [
    {
      id: nominee1,
      category_id: categoryId,
      event_id: eventId,
      name: "Kofi Asante",
      slug: "kofi-asante",
      code: "SB01",
      photo_url: null,
      bio: "Campus rap freestyle champion.",
      vote_count: 128,
      sort_order: 1,
      created_at: t,
      updated_at: t,
    },
    {
      id: nominee2,
      category_id: categoryId,
      event_id: eventId,
      name: "Abena Quaye",
      slug: "abena-quaye",
      code: "SB02",
      photo_url: null,
      bio: "Afro-fusion vocalist and songwriter.",
      vote_count: 96,
      sort_order: 2,
      created_at: t,
      updated_at: t,
    },
    {
      id: nominee3,
      category_id: category2Id,
      event_id: eventId,
      name: "Yaw Boateng",
      slug: "yaw-boateng",
      code: "CI01",
      photo_url: null,
      bio: "Lifestyle content creator.",
      vote_count: 54,
      sort_order: 1,
      created_at: t,
      updated_at: t,
    },
  ];

  const bulkPackages: BulkPackage[] = [
    {
      id: randomUUID(),
      category_id: categoryId,
      vote_count: 10,
      price: 8,
      label: "Starter pack",
      created_at: t,
    },
    {
      id: randomUUID(),
      category_id: categoryId,
      vote_count: 50,
      price: 35,
      label: "Boost pack",
      created_at: t,
    },
  ];

  return {
    profiles,
    organizers,
    events,
    categories,
    nominees,
    bulkPackages,
    payments: [],
    webhooks: [],
    votes: [],
    settlements: [],
    nominations: [],
    sessions: new Map(),
    eventSessions: new Map(),
    auditLogs: [],
    defaultCommission: 30,
  };
}

export function getStore(): Store {
  if (!globalForStore.__arkjoyStore) {
    globalForStore.__arkjoyStore = seed();
  } else {
    // Keep long-lived mock store healthy across HMR / partial updates
    for (const event of globalForStore.__arkjoyStore.events) {
      if (!event.title?.trim()) {
        event.title =
          event.public_event_code === DEMO_EVENT_CODE
            ? "Scholars Excellence Awards 2026"
            : "Untitled event";
      }
      if (!event.public_event_code) {
        event.public_event_code = generateEventCode(event.title || "Event");
      }
      if (!event.access_pin_hash) {
        event.access_pin_hash = bcrypt.hashSync(
          event.public_event_code === DEMO_EVENT_CODE ? DEMO_EVENT_PIN : "000000",
          10,
        );
      }
      if (!("last_login_at" in event)) {
        (event as ContestEvent).last_login_at = null;
      }
      if (!("deleted_at" in event)) {
        (event as ContestEvent).deleted_at = null;
      }
      if (typeof event.nominations_open !== "boolean") {
        event.nominations_open = true;
      }
      if (typeof event.voting_open !== "boolean") {
        event.voting_open = true;
      }
    }
    if (!globalForStore.__arkjoyStore.eventSessions) {
      globalForStore.__arkjoyStore.eventSessions = new Map();
    }
    if (!globalForStore.__arkjoyStore.auditLogs) {
      globalForStore.__arkjoyStore.auditLogs = [];
    }
  }
  return globalForStore.__arkjoyStore;
}

export function resetStore() {
  globalForStore.__arkjoyStore = seed();
}

export function listPublicEvents(search?: string) {
  const store = getStore();
  let events = store.events.filter(
    (e) =>
      !e.deleted_at && e.status !== "draft" && Boolean(e.title?.trim()),
  );
  if (search?.trim()) {
    const q = search.toLowerCase();
    events = events.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.description?.toLowerCase().includes(q),
    );
  }
  return events.map((e) => enrichEvent(e));
}

export function getEventBySlug(slug: string) {
  const event = getStore().events.find((e) => e.slug === slug && !e.deleted_at);
  return event ? enrichEvent(event) : null;
}

export function getEventById(id: string) {
  const event = getStore().events.find((e) => e.id === id && !e.deleted_at);
  return event ? enrichEvent(event) : null;
}

function enrichEvent(event: ContestEvent): ContestEvent {
  const store = getStore();
  const organizer = store.organizers.find((o) => o.id === event.organizer_id);
  const cats = store.categories.filter((c) => c.event_id === event.id);
  const nominees = store.nominees.filter((n) => n.event_id === event.id);
  return {
    ...event,
    organizer: organizer ?? null,
    category_count: cats.length,
    nominee_count: nominees.length,
  };
}

export function listCategories(eventId: string) {
  const store = getStore();
  return store.categories
    .filter((c) => c.event_id === eventId)
    .map((c) => ({
      ...c,
      nominee_count: store.nominees.filter((n) => n.category_id === c.id).length,
    }))
    .sort((a, b) => a.sort_order - b.sort_order);
}

export function getCategory(eventId: string, categorySlug: string) {
  return (
    listCategories(eventId).find((c) => c.slug === categorySlug) ?? null
  );
}

export function listNominees(categoryId: string, search?: string) {
  let nominees = getStore().nominees.filter((n) => n.category_id === categoryId);
  if (search?.trim()) {
    const q = search.toLowerCase();
    nominees = nominees.filter(
      (n) =>
        n.name.toLowerCase().includes(q) ||
        n.code.toLowerCase().includes(q),
    );
  }
  return nominees.sort((a, b) => a.sort_order - b.sort_order);
}

export function getNominee(id: string) {
  return getStore().nominees.find((n) => n.id === id) ?? null;
}

export function getNomineeBySlug(categoryId: string, slug: string) {
  const normalized = decodeURIComponent(slug).trim().toLowerCase();
  return (
    getStore().nominees.find(
      (n) =>
        n.category_id === categoryId &&
        n.slug.trim().toLowerCase() === normalized,
    ) ?? null
  );
}

/** Resolve nominee within an event even if category ids drifted after HMR. */
export function getNomineeByEventAndSlug(eventId: string, slug: string) {
  const normalized = decodeURIComponent(slug).trim().toLowerCase();
  return (
    getStore().nominees.find(
      (n) =>
        n.event_id === eventId && n.slug.trim().toLowerCase() === normalized,
    ) ?? null
  );
}

export function listBulkPackages(categoryId: string) {
  return getStore().bulkPackages.filter((p) => p.category_id === categoryId);
}

export function createCheckout(input: {
  nomineeId: string;
  voteQuantity: number;
  email?: string | null;
}) {
  const store = getStore();
  const nominee = store.nominees.find((n) => n.id === input.nomineeId);
  if (!nominee) throw new Error("Nominee not found");

  const category = store.categories.find((c) => c.id === nominee.category_id);
  const event = store.events.find((e) => e.id === nominee.event_id);
  if (!category || !event) throw new Error("Contest data incomplete");

  if (
    !isEventAcceptingVotes({
      status: event.status,
      startsAt: event.starts_at,
      endsAt: event.ends_at,
      votingOpen: event.voting_open,
    })
  ) {
    throw new Error("This contest is not accepting votes right now");
  }

  const packages = store.bulkPackages.filter((p) => p.category_id === category.id);
  const pricing = calculateVotePricing({
    voteQuantity: input.voteQuantity,
    unitPrice: Number(category.price_per_vote),
    commissionPercent: Number(event.platform_commission_percent),
    bulkPackages: packages.map((p) => ({
      vote_count: p.vote_count,
      price: Number(p.price),
    })),
  });

  const reference = `AJV_${Date.now()}_${randomUUID().slice(0, 8)}`;
  const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  const t = nowIso();

  const payment: PaymentAttempt = {
    id: randomUUID(),
    reference,
    event_id: event.id,
    category_id: category.id,
    nominee_id: nominee.id,
    organizer_id: event.organizer_id,
    email: input.email ?? null,
    vote_quantity: pricing.voteQuantity,
    unit_price: pricing.unitPrice,
    total_amount: pricing.totalAmount,
    platform_fee: pricing.platformFee,
    organizer_amount: pricing.organizerAmount,
    currency: "GHS",
    status: "pending",
    paystack_access_code: null,
    paystack_authorization_url: null,
    metadata: {
      nominee_name: nominee.name,
      nominee_code: nominee.code,
      category_name: category.name,
      event_title: event.title,
      used_bulk_package: pricing.usedBulkPackage,
    },
    expires_at: expires,
    paid_at: null,
    created_at: t,
    updated_at: t,
  };

  store.payments.push(payment);
  return { payment, event, category, nominee, pricing };
}

export function getPaymentByReference(reference: string) {
  return getStore().payments.find((p) => p.reference === reference) ?? null;
}

export function updatePaymentCheckout(
  reference: string,
  patch: {
    paystack_access_code?: string | null;
    paystack_authorization_url?: string | null;
  },
) {
  const payment = getPaymentByReference(reference);
  if (!payment) throw new Error("Payment not found");
  if (patch.paystack_access_code !== undefined) {
    payment.paystack_access_code = patch.paystack_access_code;
  }
  if (patch.paystack_authorization_url !== undefined) {
    payment.paystack_authorization_url = patch.paystack_authorization_url;
  }
  payment.updated_at = nowIso();
  return payment;
}

export function fulfillPayment(reference: string) {
  const store = getStore();
  const payment = store.payments.find((p) => p.reference === reference);
  if (!payment) throw new Error("Payment not found");

  const existing = store.votes.find((v) => v.payment_reference === reference);
  if (payment.status === "success" && existing) {
    return { ok: true, idempotent: true, allocation: existing };
  }

  if (payment.status !== "pending") {
    throw new Error(`Payment not pending (${payment.status})`);
  }

  if (new Date(payment.expires_at) < new Date()) {
    payment.status = "expired";
    payment.updated_at = nowIso();
    throw new Error("Payment expired");
  }

  payment.status = "success";
  payment.paid_at = nowIso();
  payment.updated_at = nowIso();

  const allocation: VoteAllocation = {
    id: randomUUID(),
    payment_id: payment.id,
    payment_reference: payment.reference,
    event_id: payment.event_id,
    category_id: payment.category_id,
    nominee_id: payment.nominee_id,
    vote_quantity: payment.vote_quantity,
    created_at: nowIso(),
  };
  store.votes.push(allocation);

  const nominee = store.nominees.find((n) => n.id === payment.nominee_id);
  if (nominee) {
    nominee.vote_count += payment.vote_quantity;
    nominee.updated_at = nowIso();
  }

  const organizer = store.organizers.find((o) => o.id === payment.organizer_id);
  const settlement: SettlementRecord = {
    id: randomUUID(),
    payment_id: payment.id,
    organizer_id: payment.organizer_id,
    event_id: payment.event_id,
    gross_amount: payment.total_amount,
    platform_fee: payment.platform_fee,
    organizer_amount: payment.organizer_amount,
    currency: payment.currency,
    paystack_subaccount_code: organizer?.paystack_subaccount_code ?? null,
    created_at: nowIso(),
  };
  store.settlements.push(settlement);

  return { ok: true, idempotent: false, allocation, settlement };
}

export function recordWebhook(input: {
  eventType: string;
  reference: string | null;
  payload: Record<string, unknown>;
  signatureValid: boolean;
}) {
  const store = getStore();
  const existing = store.webhooks.find(
    (w) =>
      w.provider === "paystack" &&
      w.event_type === input.eventType &&
      w.reference === input.reference &&
      Boolean(input.reference),
  );
  if (existing) {
    existing.payload = input.payload;
    existing.signature_valid = input.signatureValid;
    existing.processed = false;
    existing.processing_error = null;
    return existing;
  }

  const webhook: WebhookEvent = {
    id: randomUUID(),
    provider: "paystack",
    event_type: input.eventType,
    reference: input.reference,
    payload: input.payload,
    signature_valid: input.signatureValid,
    processed: false,
    processing_error: null,
    created_at: nowIso(),
  };
  store.webhooks.push(webhook);
  return webhook;
}

export function markWebhookProcessed(id: string, error?: string) {
  const webhook = getStore().webhooks.find((w) => w.id === id);
  if (!webhook) return;
  webhook.processed = !error;
  webhook.processing_error = error ?? null;
}

type StoreWithPasswords = Store & { passwords?: Map<string, string> };

function getPasswords(store: StoreWithPasswords) {
  if (!store.passwords) {
    store.passwords = new Map([
      ["admin@arkjoy.vote", "admin123"],
      ["organizer@arkjoy.vote", "organizer123"],
    ]);
  }
  return store.passwords;
}

export function loginDemo(email: string, password: string) {
  const store = getStore() as StoreWithPasswords;
  const passwords = getPasswords(store);
  if (passwords.get(email) !== password) return null;
  const profile = store.profiles.find((p) => p.email === email);
  if (!profile) return null;
  const token = randomUUID();
  store.sessions.set(token, profile.id);
  return { token, profile };
}

export function getSessionProfile(token: string | undefined | null) {
  if (!token) return null;
  const store = getStore();
  const profileId = store.sessions.get(token);
  if (!profileId) return null;
  return store.profiles.find((p) => p.id === profileId) ?? null;
}

export function getOrganizerForUser(userId: string) {
  return getStore().organizers.find((o) => o.user_id === userId) ?? null;
}

export function listOrganizerEvents(organizerId: string) {
  return getStore()
    .events.filter((e) => e.organizer_id === organizerId)
    .map(enrichEvent);
}

export function createOrganizerEvent(
  organizerId: string,
  input: {
    title: string;
    description?: string;
    startsAt?: string | null;
    endsAt?: string | null;
    status?: ContestEvent["status"];
  },
) {
  const store = getStore();
  const t = nowIso();
  let slug = slugify(input.title);
  if (store.events.some((e) => e.slug === slug)) {
    slug = `${slug}-${Date.now().toString(36)}`;
  }

  let code = generateEventCode(input.title);
  while (store.events.some((e) => e.public_event_code === code)) {
    code = generateEventCode(input.title);
  }
  const pin = generateAccessPin();

  const event: ContestEvent = {
    id: randomUUID(),
    organizer_id: organizerId,
    title: input.title,
    slug,
    description: input.description ?? null,
    banner_url: null,
    status: input.status ?? "draft",
    starts_at: input.startsAt ?? null,
    ends_at: input.endsAt ?? null,
    show_live_results: true,
    nominations_open: true,
    voting_open: false,
    platform_commission_percent: store.defaultCommission,
    public_event_code: code,
    access_pin_hash: bcrypt.hashSync(pin, 10),
    last_login_at: null,
    deleted_at: null,
    created_at: t,
    updated_at: t,
  };
  store.events.push(event);
  pushAudit("event_created", "event", event.id, {
    public_event_code: code,
  });
  return { event: enrichEvent(event), pin };
}

function pushAudit(
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: Record<string, unknown> = {},
) {
  getStore().auditLogs.push({
    id: randomUUID(),
    action,
    entity_type: entityType,
    entity_id: entityId,
    metadata,
    created_at: nowIso(),
  });
}

export async function issueEventCredentials(eventId: string) {
  const event = getStore().events.find((e) => e.id === eventId);
  if (!event) throw new Error("Event not found");

  let code = generateEventCode(event.title);
  while (
    getStore().events.some(
      (e) => e.id !== eventId && e.public_event_code === code,
    )
  ) {
    code = generateEventCode(event.title);
  }
  const pin = generateAccessPin();
  event.public_event_code = code;
  event.access_pin_hash = await hashPin(pin);
  event.updated_at = nowIso();
  pushAudit("credentials_issued", "event", event.id, {
    public_event_code: code,
  });
  return { event: enrichEvent(event), pin, public_event_code: code };
}

export async function loginWithEventCredentials(
  eventCode: string,
  pin: string,
) {
  const code = eventCode.trim().toUpperCase();
  const event = getStore().events.find(
    (e) => e.public_event_code.toUpperCase() === code && !e.deleted_at,
  );
  if (!event) return null;
  if (event.status === "suspended") return null;

  const ok = await verifyPin(pin.trim(), event.access_pin_hash);
  if (!ok) {
    pushAudit("login_failed", "event", event.id, { public_event_code: code });
    return null;
  }

  const token = randomUUID();
  getStore().eventSessions.set(token, event.id);
  event.last_login_at = nowIso();
  pushAudit("login_success", "event", event.id, { public_event_code: code });
  return { token, event: enrichEvent(event) };
}

export function getEventSession(token: string | undefined | null) {
  if (!token) return null;
  const eventId = getStore().eventSessions.get(token);
  if (!eventId) return null;
  return getEventById(eventId);
}

export function clearEventSession(token: string | undefined | null) {
  if (!token) return;
  getStore().eventSessions.delete(token);
}

export function listNominationsForEvent(eventId: string) {
  return getStore().nominations.filter((n) => n.event_id === eventId);
}

export function listSettlementsForEvent(eventId: string) {
  return getStore().settlements.filter((s) => s.event_id === eventId);
}

export function eventSalesTotals(eventId: string) {
  const settlements = listSettlementsForEvent(eventId);
  return {
    gross: settlements.reduce((s, r) => s + r.gross_amount, 0),
    fees: settlements.reduce((s, r) => s + r.platform_fee, 0),
    net: settlements.reduce((s, r) => s + r.organizer_amount, 0),
    count: settlements.length,
  };
}

export function ensureOrganizer(input: {
  businessName: string;
  email?: string;
  phone?: string;
  settlementBank?: string;
  settlementAccountNumber?: string;
  subaccountCode?: string;
}) {
  const store = getStore();
  const existing = store.organizers.find(
    (o) =>
      o.business_name.toLowerCase() === input.businessName.trim().toLowerCase(),
  );
  if (existing) {
    Object.assign(existing, {
      phone: input.phone ?? existing.phone,
      settlement_bank: input.settlementBank ?? existing.settlement_bank,
      settlement_account_number:
        input.settlementAccountNumber ?? existing.settlement_account_number,
      paystack_subaccount_code:
        input.subaccountCode ?? existing.paystack_subaccount_code,
      updated_at: nowIso(),
    });
    if (input.email?.trim()) {
      const profile = store.profiles.find((p) => p.id === existing.user_id);
      if (profile) {
        profile.email = input.email.trim().toLowerCase();
        profile.updated_at = nowIso();
      }
    }
    return existing;
  }

  const t = nowIso();
  const profile: Profile = {
    id: randomUUID(),
    email:
      input.email?.trim().toLowerCase() ||
      `${slugify(input.businessName) || "org"}@events.arkjoy.vote`,
    full_name: input.businessName,
    role: "organizer",
    created_at: t,
    updated_at: t,
  };
  store.profiles.push(profile);
  const org: Organizer = {
    id: randomUUID(),
    user_id: profile.id,
    business_name: input.businessName.trim(),
    phone: input.phone ?? null,
    paystack_subaccount_code: input.subaccountCode ?? null,
    paystack_business_name: input.businessName.trim(),
    settlement_bank: input.settlementBank ?? null,
    settlement_account_number: input.settlementAccountNumber ?? null,
    is_verified: Boolean(input.subaccountCode),
    created_at: t,
    updated_at: t,
  };
  store.organizers.push(org);
  return org;
}

export function listOrganizers() {
  return [...getStore().organizers];
}

export function updateEvent(
  eventId: string,
  patch: Partial<
    Pick<
      ContestEvent,
      | "title"
      | "description"
      | "status"
      | "starts_at"
      | "ends_at"
      | "show_live_results"
      | "nominations_open"
      | "voting_open"
      | "platform_commission_percent"
      | "banner_url"
    >
  >,
) {
  const event = getStore().events.find((e) => e.id === eventId);
  if (!event || event.deleted_at) throw new Error("Event not found");
  const cleaned = Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== undefined),
  );
  Object.assign(event, cleaned, { updated_at: nowIso() });

  // Ending or suspending an event also closes nominations + voting.
  if (event.status === "ended" || event.status === "suspended") {
    event.nominations_open = false;
    event.voting_open = false;
  }

  return enrichEvent(event);
}

/**
 * Removes an event from all public and organizer views while preserving
 * payment, settlement, vote, and audit records.
 */
export function deleteEvent(eventId: string) {
  const store = getStore();
  const event = store.events.find((e) => e.id === eventId);
  if (!event || event.deleted_at) throw new Error("Event not found");
  if (event.voting_open) {
    throw new Error("The organizer must close voting before this event can be deleted");
  }

  const organizer = store.organizers.find((o) => o.id === event.organizer_id);
  event.deleted_at = nowIso();
  event.status = "ended";
  event.nominations_open = false;
  event.voting_open = false;
  event.updated_at = event.deleted_at;

  for (const [token, sessionEventId] of store.eventSessions.entries()) {
    if (sessionEventId === eventId) store.eventSessions.delete(token);
  }

  pushAudit("event_deleted", "event", event.id, {
    title: event.title,
    organizer_id: organizer?.id ?? null,
    organizer_name: organizer?.business_name ?? null,
  });
  return { id: event.id, deleted_at: event.deleted_at };
}

export function createCategory(
  eventId: string,
  input: { name: string; code: string; pricePerVote: number },
) {
  const store = getStore();
  const t = nowIso();
  const category: Category = {
    id: randomUUID(),
    event_id: eventId,
    name: input.name,
    slug: slugify(input.name),
    code: input.code.toUpperCase(),
    price_per_vote: input.pricePerVote,
    sort_order: store.categories.filter((c) => c.event_id === eventId).length + 1,
    created_at: t,
    updated_at: t,
  };
  store.categories.push(category);
  return category;
}

export function createNominee(
  categoryId: string,
  input: { name: string; code: string; bio?: string; photoUrl?: string | null },
) {
  const store = getStore();
  const category = store.categories.find((c) => c.id === categoryId);
  if (!category) throw new Error("Category not found");
  const t = nowIso();
  const nominee: Nominee = {
    id: randomUUID(),
    category_id: categoryId,
    event_id: category.event_id,
    name: input.name,
    slug: slugify(input.name),
    code: input.code.toUpperCase(),
    photo_url: input.photoUrl ?? null,
    bio: input.bio ?? null,
    vote_count: 0,
    sort_order:
      store.nominees.filter((n) => n.category_id === categoryId).length + 1,
    created_at: t,
    updated_at: t,
  };
  store.nominees.push(nominee);
  return nominee;
}

export function updateCategoryPrice(categoryId: string, pricePerVote: number) {
  if (!Number.isFinite(pricePerVote) || pricePerVote <= 0) {
    throw new Error("Vote price must be greater than zero");
  }
  const category = getStore().categories.find((c) => c.id === categoryId);
  if (!category) throw new Error("Category not found");
  category.price_per_vote = Math.round(pricePerVote * 100) / 100;
  category.updated_at = nowIso();
  pushAudit("category_price_updated", "category", category.id, {
    price_per_vote: category.price_per_vote,
  });
  return category;
}

export function adminStats() {
  const store = getStore();
  const successful = store.payments.filter((p) => p.status === "success");
  return {
    events: store.events.filter((event) => !event.deleted_at).length,
    organizers: store.organizers.length,
    payments: store.payments.length,
    successfulPayments: successful.length,
    grossRevenue: successful.reduce((s, p) => s + p.total_amount, 0),
    platformFees: successful.reduce((s, p) => s + p.platform_fee, 0),
    votesCast: store.votes.reduce((s, v) => s + v.vote_quantity, 0),
  };
}

export function listAllPayments() {
  return [...getStore().payments].sort(
    (a, b) => +new Date(b.created_at) - +new Date(a.created_at),
  );
}

export function listSettlementsForOrganizer(organizerId: string) {
  return getStore().settlements.filter((s) => s.organizer_id === organizerId);
}

export function organizerSalesTotals(organizerId: string) {
  const settlements = listSettlementsForOrganizer(organizerId);
  return {
    gross: settlements.reduce((s, r) => s + r.gross_amount, 0),
    fees: settlements.reduce((s, r) => s + r.platform_fee, 0),
    net: settlements.reduce((s, r) => s + r.organizer_amount, 0),
    count: settlements.length,
  };
}

export function categoryResults(categoryId: string) {
  const nominees = listNominees(categoryId);
  const total = nominees.reduce((s, n) => s + n.vote_count, 0);
  return nominees
    .map((n) => ({
      ...n,
      percentage: total === 0 ? 0 : Math.round((n.vote_count / total) * 1000) / 10,
    }))
    .sort((a, b) => b.vote_count - a.vote_count);
}

export function upsertOrganizer(
  userId: string,
  input: {
    businessName: string;
    phone?: string;
    settlementBank?: string;
    settlementAccountNumber?: string;
    subaccountCode?: string;
  },
) {
  const store = getStore();
  let org = store.organizers.find((o) => o.user_id === userId);
  const t = nowIso();
  if (!org) {
    org = {
      id: randomUUID(),
      user_id: userId,
      business_name: input.businessName,
      phone: input.phone ?? null,
      paystack_subaccount_code: input.subaccountCode ?? null,
      paystack_business_name: input.businessName,
      settlement_bank: input.settlementBank ?? null,
      settlement_account_number: input.settlementAccountNumber ?? null,
      is_verified: Boolean(input.subaccountCode),
      created_at: t,
      updated_at: t,
    };
    store.organizers.push(org);
    const profile = store.profiles.find((p) => p.id === userId);
    if (profile && profile.role === "voter") profile.role = "organizer";
  } else {
    Object.assign(org, {
      business_name: input.businessName,
      phone: input.phone ?? org.phone,
      settlement_bank: input.settlementBank ?? org.settlement_bank,
      settlement_account_number:
        input.settlementAccountNumber ?? org.settlement_account_number,
      paystack_subaccount_code:
        input.subaccountCode ?? org.paystack_subaccount_code,
      paystack_business_name: input.businessName,
      is_verified: Boolean(input.subaccountCode ?? org.paystack_subaccount_code),
      updated_at: t,
    });
  }
  return org;
}

export function registerDemoUser(input: {
  email: string;
  password: string;
  fullName: string;
  asOrganizer?: boolean;
}) {
  const store = getStore();
  if (store.profiles.some((p) => p.email === input.email)) {
    throw new Error("Email already registered");
  }
  const t = nowIso();
  const profile: Profile = {
    id: randomUUID(),
    email: input.email,
    full_name: input.fullName,
    role: input.asOrganizer ? "organizer" : "voter",
    created_at: t,
    updated_at: t,
  };
  store.profiles.push(profile);
  getPasswords(store as StoreWithPasswords).set(input.email, input.password);
  return profile;
}

export function listNominationEvents() {
  return listPublicEvents().filter((e) =>
    isEventAcceptingNominations({
      status: e.status,
      nominationsOpen: e.nominations_open,
    }),
  );
}

export function submitNomination(input: {
  eventId: string;
  categoryId?: string | null;
  fullName: string;
  email: string;
  phone: string;
  bio: string;
  photoUrl?: string;
}) {
  const store = getStore();
  const event = store.events.find((e) => e.id === input.eventId);
  if (
    !event ||
    !isEventAcceptingNominations({
      status: event.status,
      nominationsOpen: event.nominations_open,
    })
  ) {
    throw new Error("Nominations are not open for this event");
  }
  if (!input.phone.trim()) {
    throw new Error("Phone number is required");
  }
  if (!input.bio.trim() || input.bio.trim().length < 10) {
    throw new Error("Please explain why they should be nominated");
  }
  const nomination: Nomination = {
    id: randomUUID(),
    event_id: input.eventId,
    category_id: input.categoryId ?? null,
    full_name: input.fullName,
    email: input.email,
    phone: input.phone.trim(),
    bio: input.bio.trim(),
    photo_url: input.photoUrl ?? null,
    status: "pending",
    created_at: nowIso(),
  };
  store.nominations.push(nomination);
  return nomination;
}

export function approveNomination(nominationId: string, eventId: string) {
  const store = getStore();
  const nomination = store.nominations.find((n) => n.id === nominationId);
  if (!nomination || nomination.event_id !== eventId) {
    throw new Error("Nomination not found");
  }
  if (nomination.status === "approved") {
    throw new Error("Nomination is already approved");
  }
  if (!nomination.category_id) {
    throw new Error("Assign a category before approving this nomination");
  }

  const category = store.categories.find(
    (c) =>
      c.id === nomination.category_id && c.event_id === nomination.event_id,
  );
  if (!category) throw new Error("Nomination category not found");

  const existingCount = store.nominees.filter(
    (n) => n.category_id === category.id,
  ).length;
  const code = `${category.code}${String(existingCount + 1).padStart(2, "0")}`;
  const nominee = createNominee(category.id, {
    name: nomination.full_name,
    code,
    bio: nomination.bio ?? undefined,
    photoUrl: nomination.photo_url,
  });
  nomination.status = "approved";
  pushAudit("nomination_approved", "nomination", nomination.id, {
    nominee_id: nominee.id,
  });
  return { nomination, nominee };
}

export function listNominationsForOrganizer(organizerId: string) {
  const store = getStore();
  const eventIds = new Set(
    store.events.filter((e) => e.organizer_id === organizerId).map((e) => e.id),
  );
  return store.nominations.filter((n) => eventIds.has(n.event_id));
}

export function setDefaultCommission(percent: number) {
  getStore().defaultCommission = percent;
  return percent;
}

export function getDefaultCommissionPublic() {
  return getStore().defaultCommission;
}

export function getOrganizerById(id: string) {
  return getStore().organizers.find((o) => o.id === id) ?? null;
}

export function updateOrganizer(
  id: string,
  patch: Partial<
    Pick<
      Organizer,
      | "phone"
      | "paystack_subaccount_code"
      | "paystack_business_name"
      | "settlement_bank"
      | "settlement_account_number"
      | "is_verified"
    >
  >,
) {
  const organizer = getOrganizerById(id);
  if (!organizer) throw new Error("Organizer not found");
  Object.assign(organizer, patch, { updated_at: nowIso() });
  return organizer;
}

export function getProfileById(id: string) {
  return getStore().profiles.find((p) => p.id === id) ?? null;
}

export function listActiveEventsForAdmin() {
  return getStore()
    .events.filter((e) => !e.deleted_at)
    .map((e) => enrichEvent(e));
}

export async function uploadNomineePhoto(
  _path: string,
  bytes: Buffer,
  contentType: string,
) {
  return `data:${contentType};base64,${bytes.toString("base64")}`;
}

export function consumeRateLimit(key: string, limit: number, windowMs: number) {
  // Re-export pattern used by data facade — mock uses in-process map via api.ts callers.
  // Kept for interface parity; real rate limiting is handled in src/lib/api.ts.
  void key;
  void limit;
  void windowMs;
  return true;
}
