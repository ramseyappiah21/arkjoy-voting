import { randomUUID } from "crypto";
import { createServiceClient } from "@/lib/supabase/admin";
import {
  generateAccessPin,
  generateEventCode,
  hashPin,
  verifyPin,
} from "@/lib/credentials";
import {
  calculateVotePricing,
  isEventAcceptingNominations,
  isEventAcceptingVotes,
} from "@/lib/pricing";
import { slugify } from "@/lib/utils";
import type {
  BulkPackage,
  Category,
  ContestEvent,
  Nominee,
  Organizer,
  PaymentAttempt,
  Profile,
  SettlementRecord,
  WebhookEvent,
} from "@/types/database";

export type Nomination = {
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

function db() {
  return createServiceClient();
}

function nowIso() {
  return new Date().toISOString();
}

function mapEvent(row: ContestEvent & { organizers?: Organizer | Organizer[] | null }): ContestEvent {
  const organizer = Array.isArray(row.organizers)
    ? row.organizers[0] ?? null
    : row.organizers ?? null;
  const { organizers: _omit, ...event } = row as ContestEvent & {
    organizers?: unknown;
  };
  return { ...event, organizer };
}

export async function listPublicEvents(search?: string) {
  let query = db()
    .from("events")
    .select("*, organizers(*)")
    .is("deleted_at", null)
    .neq("status", "draft")
    .order("created_at", { ascending: false });

  if (search?.trim()) {
    const q = `%${search.trim()}%`;
    query = query.or(`title.ilike.${q},description.ilike.${q}`);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const events = (data ?? []) as Array<ContestEvent & { organizers?: Organizer }>;
  const enriched: ContestEvent[] = [];
  for (const event of events) {
    const mapped = mapEvent(event);
    const [{ count: categoryCount }, { count: nomineeCount }] = await Promise.all([
      db()
        .from("categories")
        .select("*", { count: "exact", head: true })
        .eq("event_id", event.id),
      db()
        .from("nominees")
        .select("*", { count: "exact", head: true })
        .eq("event_id", event.id),
    ]);
    enriched.push({
      ...mapped,
      category_count: categoryCount ?? 0,
      nominee_count: nomineeCount ?? 0,
    });
  }
  return enriched;
}

export async function getEventBySlug(slug: string) {
  const { data, error } = await db()
    .from("events")
    .select("*, organizers(*)")
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return mapEvent(data as ContestEvent & { organizers?: Organizer });
}

export async function getEventById(id: string) {
  const { data, error } = await db()
    .from("events")
    .select("*, organizers(*)")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return mapEvent(data as ContestEvent & { organizers?: Organizer });
}

export async function listCategories(eventId: string) {
  const { data, error } = await db()
    .from("categories")
    .select("*")
    .eq("event_id", eventId)
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  const categories = (data ?? []) as Category[];
  const withCounts: Category[] = [];
  for (const category of categories) {
    const { count } = await db()
      .from("nominees")
      .select("*", { count: "exact", head: true })
      .eq("category_id", category.id);
    withCounts.push({ ...category, nominee_count: count ?? 0 });
  }
  return withCounts;
}

export async function getCategory(eventId: string, categorySlug: string) {
  const { data, error } = await db()
    .from("categories")
    .select("*")
    .eq("event_id", eventId)
    .eq("slug", categorySlug.trim().toLowerCase())
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Category | null) ?? null;
}

export async function listNominees(categoryId: string, search?: string) {
  let query = db()
    .from("nominees")
    .select("*")
    .eq("category_id", categoryId)
    .order("sort_order", { ascending: true });
  if (search?.trim()) {
    const q = `%${search.trim()}%`;
    query = query.or(`name.ilike.${q},code.ilike.${q}`);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as Nominee[];
}

export async function getNominee(id: string) {
  const { data, error } = await db()
    .from("nominees")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Nominee | null) ?? null;
}

export async function getNomineeBySlug(categoryId: string, slug: string) {
  const normalized = decodeURIComponent(slug).trim().toLowerCase();
  const { data, error } = await db()
    .from("nominees")
    .select("*")
    .eq("category_id", categoryId)
    .eq("slug", normalized)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Nominee | null) ?? null;
}

export async function getNomineeByEventAndSlug(eventId: string, slug: string) {
  const normalized = decodeURIComponent(slug).trim().toLowerCase();
  const { data, error } = await db()
    .from("nominees")
    .select("*")
    .eq("event_id", eventId)
    .eq("slug", normalized)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Nominee | null) ?? null;
}

export async function listBulkPackages(categoryId: string) {
  const { data, error } = await db()
    .from("bulk_packages")
    .select("*")
    .eq("category_id", categoryId)
    .order("vote_count", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as BulkPackage[];
}

export async function createCheckout(input: {
  nomineeId: string;
  voteQuantity: number;
  email?: string | null;
}) {
  const nominee = await getNominee(input.nomineeId);
  if (!nominee) throw new Error("Nominee not found");

  const { data: category, error: catError } = await db()
    .from("categories")
    .select("*")
    .eq("id", nominee.category_id)
    .single();
  if (catError || !category) throw new Error("Contest data incomplete");

  const event = await getEventById(nominee.event_id);
  if (!event) throw new Error("Contest data incomplete");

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

  const { data: organizer } = await db()
    .from("organizers")
    .select("*")
    .eq("id", event.organizer_id)
    .maybeSingle();
  if (!organizer?.paystack_subaccount_code || !organizer.is_verified) {
    throw new Error(
      "This contest is not ready to accept payments. Organizer settlement is not configured.",
    );
  }

  const packages = await listBulkPackages(category.id);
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

  const paymentInsert = {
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
    status: "pending" as const,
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

  const { data: payment, error } = await db()
    .from("payment_attempts")
    .insert(paymentInsert)
    .select("*")
    .single();
  if (error || !payment) throw new Error(error?.message ?? "Failed to create payment");

  return {
    payment: payment as PaymentAttempt,
    event,
    category: category as Category,
    nominee,
    pricing,
    organizer: organizer as Organizer,
  };
}

export async function updatePaymentCheckout(
  reference: string,
  patch: {
    paystack_access_code?: string | null;
    paystack_authorization_url?: string | null;
  },
) {
  const { data, error } = await db()
    .from("payment_attempts")
    .update({ ...patch, updated_at: nowIso() })
    .eq("reference", reference)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as PaymentAttempt;
}

export async function getPaymentByReference(reference: string) {
  const { data, error } = await db()
    .from("payment_attempts")
    .select("*")
    .eq("reference", reference)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as PaymentAttempt | null) ?? null;
}

export async function fulfillPayment(reference: string) {
  const { data, error } = await db().rpc("fulfill_successful_payment", {
    p_reference: reference,
  });
  if (error) throw new Error(error.message);
  const result = data as { ok: boolean; idempotent: boolean; allocation_id?: string };
  return {
    ok: result.ok,
    idempotent: result.idempotent,
    allocation: result.allocation_id
      ? { id: result.allocation_id, payment_reference: reference }
      : null,
  };
}

export async function recordWebhook(input: {
  eventType: string;
  reference: string | null;
  payload: Record<string, unknown>;
  signatureValid: boolean;
}) {
  // Prefer updating an existing row for the same provider/event/reference
  // so a bad first write does not permanently poison retries.
  if (input.reference) {
    const { data: existing } = await db()
      .from("webhook_events")
      .select("*")
      .eq("provider", "paystack")
      .eq("event_type", input.eventType)
      .eq("reference", input.reference)
      .maybeSingle();

    if (existing) {
      const { data, error } = await db()
        .from("webhook_events")
        .update({
          payload: input.payload,
          signature_valid: input.signatureValid,
          processed: false,
          processing_error: null,
        })
        .eq("id", existing.id)
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      return data as WebhookEvent;
    }
  }

  const insert = {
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
  const { data, error } = await db()
    .from("webhook_events")
    .insert(insert)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as WebhookEvent;
}

export async function markWebhookProcessed(id: string, errorMessage?: string) {
  const { error } = await db()
    .from("webhook_events")
    .update({
      processed: true,
      processing_error: errorMessage ?? null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function getOrganizerForUser(userId: string) {
  const { data, error } = await db()
    .from("organizers")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Organizer | null) ?? null;
}

export async function createOrganizerEvent(
  organizerId: string,
  input: {
    title: string;
    description?: string;
    startsAt?: string | null;
    endsAt?: string | null;
    status?: ContestEvent["status"];
  },
) {
  const t = nowIso();
  let slug = slugify(input.title);
  const { data: existingSlug } = await db()
    .from("events")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (existingSlug) slug = `${slug}-${Date.now().toString(36)}`;

  let code = generateEventCode(input.title);
  for (let i = 0; i < 5; i++) {
    const { data: clash } = await db()
      .from("events")
      .select("id")
      .eq("public_event_code", code)
      .maybeSingle();
    if (!clash) break;
    code = generateEventCode(input.title);
  }

  const pin = generateAccessPin();
  const eventInsert = {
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
    platform_commission_percent: await getDefaultCommission(),
    public_event_code: code,
    access_pin_hash: await hashPin(pin),
    last_login_at: null,
    deleted_at: null,
    created_at: t,
    updated_at: t,
  };

  const { data: event, error } = await db()
    .from("events")
    .insert(eventInsert)
    .select("*")
    .single();
  if (error || !event) throw new Error(error?.message ?? "Failed to create event");

  await db().from("audit_logs").insert({
    id: randomUUID(),
    action: "event_created",
    entity_type: "event",
    entity_id: event.id,
    metadata: { public_event_code: code },
    created_at: t,
  });

  return { event: event as ContestEvent, pin };
}

async function getDefaultCommission() {
  const { data } = await db()
    .from("platform_settings")
    .select("default_commission_percent")
    .limit(1)
    .maybeSingle();
  return Number(data?.default_commission_percent ?? 30);
}

export async function issueEventCredentials(eventId: string) {
  const event = await getEventById(eventId);
  if (!event) throw new Error("Event not found");

  let code = generateEventCode(event.title);
  for (let i = 0; i < 5; i++) {
    const { data: clash } = await db()
      .from("events")
      .select("id")
      .eq("public_event_code", code)
      .neq("id", eventId)
      .maybeSingle();
    if (!clash) break;
    code = generateEventCode(event.title);
  }
  const pin = generateAccessPin();
  const { data, error } = await db()
    .from("events")
    .update({
      public_event_code: code,
      access_pin_hash: await hashPin(pin),
      updated_at: nowIso(),
    })
    .eq("id", eventId)
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Failed to issue credentials");
  return {
    event: data as ContestEvent,
    public_event_code: code,
    pin,
  };
}

export async function loginWithEventCredentials(eventCode: string, pin: string) {
  const code = eventCode.trim().toUpperCase();
  const { data: event, error } = await db()
    .from("events")
    .select("*")
    .eq("public_event_code", code)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!event || event.status === "suspended") return null;

  const ok = await verifyPin(pin.trim(), event.access_pin_hash);
  if (!ok) {
    await db().from("audit_logs").insert({
      id: randomUUID(),
      action: "login_failed",
      entity_type: "event",
      entity_id: event.id,
      metadata: { public_event_code: code },
      created_at: nowIso(),
    });
    return null;
  }

  const token = randomUUID();
  const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
  const { error: sessionError } = await db().from("event_sessions").insert({
    token,
    event_id: event.id,
    expires_at: expiresAt,
    created_at: nowIso(),
  });
  if (sessionError) throw new Error(sessionError.message);

  await db()
    .from("events")
    .update({ last_login_at: nowIso(), updated_at: nowIso() })
    .eq("id", event.id);

  await db().from("audit_logs").insert({
    id: randomUUID(),
    action: "login_success",
    entity_type: "event",
    entity_id: event.id,
    metadata: { public_event_code: code },
    created_at: nowIso(),
  });

  return { token, event: event as ContestEvent };
}

export async function getEventSession(token: string | undefined | null) {
  if (!token) return null;
  const { data: session } = await db()
    .from("event_sessions")
    .select("*")
    .eq("token", token)
    .maybeSingle();
  if (!session) return null;
  if (new Date(session.expires_at) < new Date()) {
    await db().from("event_sessions").delete().eq("token", token);
    return null;
  }
  return getEventById(session.event_id);
}

export async function clearEventSession(token: string | undefined | null) {
  if (!token) return;
  await db().from("event_sessions").delete().eq("token", token);
}

export async function listNominationsForEvent(eventId: string) {
  const { data, error } = await db()
    .from("nominations")
    .select("*")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Nomination[];
}

export async function listSettlementsForEvent(eventId: string) {
  const { data, error } = await db()
    .from("settlement_records")
    .select("*")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as SettlementRecord[];
}

export async function eventSalesTotals(eventId: string) {
  const settlements = await listSettlementsForEvent(eventId);
  return {
    gross: settlements.reduce((s, r) => s + Number(r.gross_amount), 0),
    fees: settlements.reduce((s, r) => s + Number(r.platform_fee), 0),
    net: settlements.reduce((s, r) => s + Number(r.organizer_amount), 0),
    count: settlements.length,
  };
}

export async function ensureOrganizer(input: {
  businessName: string;
  email?: string;
  phone?: string;
  settlementBank?: string;
  settlementAccountNumber?: string;
  subaccountCode?: string;
}) {
  const { data: existing } = await db()
    .from("organizers")
    .select("*")
    .ilike("business_name", input.businessName.trim())
    .maybeSingle();

  if (existing) {
    const { data, error } = await db()
      .from("organizers")
      .update({
        phone: input.phone ?? existing.phone,
        settlement_bank: input.settlementBank ?? existing.settlement_bank,
        settlement_account_number:
          input.settlementAccountNumber ?? existing.settlement_account_number,
        paystack_subaccount_code:
          input.subaccountCode ?? existing.paystack_subaccount_code,
        is_verified: Boolean(
          input.subaccountCode ?? existing.paystack_subaccount_code,
        ),
        updated_at: nowIso(),
      })
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    if (input.email?.trim()) {
      await db()
        .from("profiles")
        .update({
          email: input.email.trim().toLowerCase(),
          updated_at: nowIso(),
        })
        .eq("id", existing.user_id);
    }
    return data as Organizer;
  }

  const profileId = randomUUID();
  const t = nowIso();
  const email =
    input.email?.trim().toLowerCase() ||
    `${slugify(input.businessName) || "org"}@events.arkjoy.vote`;

  const { error: profileError } = await db().from("profiles").insert({
    id: profileId,
    email,
    full_name: input.businessName,
    role: "organizer",
    created_at: t,
    updated_at: t,
  });
  if (profileError) throw new Error(profileError.message);

  const { data: org, error } = await db()
    .from("organizers")
    .insert({
      id: randomUUID(),
      user_id: profileId,
      business_name: input.businessName.trim(),
      phone: input.phone ?? null,
      paystack_subaccount_code: input.subaccountCode ?? null,
      paystack_business_name: input.businessName.trim(),
      settlement_bank: input.settlementBank ?? null,
      settlement_account_number: input.settlementAccountNumber ?? null,
      is_verified: Boolean(input.subaccountCode),
      created_at: t,
      updated_at: t,
    })
    .select("*")
    .single();
  if (error || !org) throw new Error(error?.message ?? "Failed to create organizer");
  return org as Organizer;
}

export async function listOrganizers() {
  const { data, error } = await db()
    .from("organizers")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Organizer[];
}

export async function updateEvent(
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
  const event = await getEventById(eventId);
  if (!event) throw new Error("Event not found");

  const cleaned = Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== undefined),
  );
  const nextStatus = (cleaned.status as ContestEvent["status"] | undefined) ?? event.status;
  if (nextStatus === "ended" || nextStatus === "suspended") {
    Object.assign(cleaned, {
      nominations_open: false,
      voting_open: false,
    });
  }

  const { data, error } = await db()
    .from("events")
    .update({ ...cleaned, updated_at: nowIso() })
    .eq("id", eventId)
    .select("*, organizers(*)")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Failed to update event");
  return mapEvent(data as ContestEvent & { organizers?: Organizer });
}

export async function deleteEvent(eventId: string) {
  const event = await getEventById(eventId);
  if (!event) throw new Error("Event not found");
  if (event.voting_open) {
    throw new Error("The organizer must close voting before this event can be deleted");
  }

  const deletedAt = nowIso();
  const { error } = await db()
    .from("events")
    .update({
      deleted_at: deletedAt,
      status: "ended",
      nominations_open: false,
      voting_open: false,
      updated_at: deletedAt,
    })
    .eq("id", eventId);
  if (error) throw new Error(error.message);

  await db().from("event_sessions").delete().eq("event_id", eventId);
  await db().from("audit_logs").insert({
    id: randomUUID(),
    action: "event_deleted",
    entity_type: "event",
    entity_id: eventId,
    metadata: { title: event.title },
    created_at: deletedAt,
  });

  return { id: eventId, deleted_at: deletedAt };
}

export async function createCategory(
  eventId: string,
  input: { name: string; code: string; pricePerVote: number },
) {
  const existing = await listCategories(eventId);
  const { data, error } = await db()
    .from("categories")
    .insert({
      id: randomUUID(),
      event_id: eventId,
      name: input.name,
      slug: slugify(input.name),
      code: input.code.toUpperCase(),
      price_per_vote: input.pricePerVote,
      sort_order: existing.length + 1,
      created_at: nowIso(),
      updated_at: nowIso(),
    })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Failed to create category");
  return data as Category;
}

export async function createNominee(
  categoryId: string,
  input: { name: string; code: string; bio?: string; photoUrl?: string | null },
) {
  const { data: category } = await db()
    .from("categories")
    .select("*")
    .eq("id", categoryId)
    .maybeSingle();
  if (!category) throw new Error("Category not found");

  const { count } = await db()
    .from("nominees")
    .select("*", { count: "exact", head: true })
    .eq("category_id", categoryId);

  const { data, error } = await db()
    .from("nominees")
    .insert({
      id: randomUUID(),
      category_id: categoryId,
      event_id: category.event_id,
      name: input.name,
      slug: slugify(input.name),
      code: input.code.toUpperCase(),
      photo_url: input.photoUrl ?? null,
      bio: input.bio ?? null,
      vote_count: 0,
      sort_order: (count ?? 0) + 1,
      created_at: nowIso(),
      updated_at: nowIso(),
    })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Failed to create nominee");
  return data as Nominee;
}

export async function updateCategoryPrice(categoryId: string, pricePerVote: number) {
  if (!Number.isFinite(pricePerVote) || pricePerVote <= 0) {
    throw new Error("Vote price must be greater than zero");
  }
  const { data, error } = await db()
    .from("categories")
    .update({
      price_per_vote: Math.round(pricePerVote * 100) / 100,
      updated_at: nowIso(),
    })
    .eq("id", categoryId)
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Category not found");
  return data as Category;
}

export async function adminStats() {
  const [
    { count: events },
    { count: organizers },
    { data: payments },
    { data: votes },
  ] = await Promise.all([
    db()
      .from("events")
      .select("*", { count: "exact", head: true })
      .is("deleted_at", null),
    db().from("organizers").select("*", { count: "exact", head: true }),
    db().from("payment_attempts").select("status,total_amount,platform_fee"),
    db().from("vote_allocations").select("vote_quantity"),
  ]);

  const paymentRows = payments ?? [];
  const successful = paymentRows.filter((p) => p.status === "success");
  return {
    events: events ?? 0,
    organizers: organizers ?? 0,
    payments: paymentRows.length,
    successfulPayments: successful.length,
    grossRevenue: successful.reduce((s, p) => s + Number(p.total_amount), 0),
    platformFees: successful.reduce((s, p) => s + Number(p.platform_fee), 0),
    votesCast: (votes ?? []).reduce((s, v) => s + Number(v.vote_quantity), 0),
  };
}

export async function listAllPayments() {
  const { data, error } = await db()
    .from("payment_attempts")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as PaymentAttempt[];
}

export async function categoryResults(categoryId: string) {
  const nominees = await listNominees(categoryId);
  const total = nominees.reduce((s, n) => s + n.vote_count, 0);
  return nominees
    .map((n) => ({
      ...n,
      percentage: total === 0 ? 0 : Math.round((n.vote_count / total) * 1000) / 10,
    }))
    .sort((a, b) => b.vote_count - a.vote_count);
}

export async function listNominationEvents() {
  const events = await listPublicEvents();
  return events.filter((e) =>
    isEventAcceptingNominations({
      status: e.status,
      nominationsOpen: e.nominations_open,
    }),
  );
}

export async function submitNomination(input: {
  eventId: string;
  categoryId?: string | null;
  fullName: string;
  email: string;
  phone: string;
  bio: string;
  photoUrl?: string;
}) {
  const event = await getEventById(input.eventId);
  if (
    !event ||
    !isEventAcceptingNominations({
      status: event.status,
      nominationsOpen: event.nominations_open,
    })
  ) {
    throw new Error("Nominations are not open for this event");
  }
  if (!input.phone.trim()) throw new Error("Phone number is required");
  if (!input.bio.trim() || input.bio.trim().length < 10) {
    throw new Error("Please explain why they should be nominated");
  }

  const { data, error } = await db()
    .from("nominations")
    .insert({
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
    })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Failed to submit nomination");
  return data as Nomination;
}

export async function approveNomination(nominationId: string, eventId: string) {
  const { data: nomination, error } = await db()
    .from("nominations")
    .select("*")
    .eq("id", nominationId)
    .eq("event_id", eventId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!nomination) throw new Error("Nomination not found");
  if (nomination.status === "approved") {
    throw new Error("Nomination is already approved");
  }
  if (!nomination.category_id) {
    throw new Error("Assign a category before approving this nomination");
  }

  const { data: category } = await db()
    .from("categories")
    .select("*")
    .eq("id", nomination.category_id)
    .eq("event_id", eventId)
    .maybeSingle();
  if (!category) throw new Error("Nomination category not found");

  const { count } = await db()
    .from("nominees")
    .select("*", { count: "exact", head: true })
    .eq("category_id", category.id);
  const code = `${category.code}${String((count ?? 0) + 1).padStart(2, "0")}`;
  const nominee = await createNominee(category.id, {
    name: nomination.full_name,
    code,
    bio: nomination.bio ?? undefined,
    photoUrl: nomination.photo_url,
  });

  const { data: updated, error: updateError } = await db()
    .from("nominations")
    .update({ status: "approved" })
    .eq("id", nominationId)
    .select("*")
    .single();
  if (updateError) throw new Error(updateError.message);

  return { nomination: updated as Nomination, nominee };
}

export async function setDefaultCommission(percent: number) {
  const { data: existing } = await db()
    .from("platform_settings")
    .select("id")
    .limit(1)
    .maybeSingle();
  if (existing) {
    await db()
      .from("platform_settings")
      .update({
        default_commission_percent: percent,
        updated_at: nowIso(),
      })
      .eq("id", existing.id);
  } else {
    await db().from("platform_settings").insert({
      id: randomUUID(),
      default_commission_percent: percent,
      updated_at: nowIso(),
    });
  }
  return percent;
}

export async function getDefaultCommissionPublic() {
  return getDefaultCommission();
}

export async function getOrganizerById(id: string) {
  const { data, error } = await db()
    .from("organizers")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Organizer | null) ?? null;
}

export async function updateOrganizer(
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
  const { data, error } = await db()
    .from("organizers")
    .update({ ...patch, updated_at: nowIso() })
    .eq("id", id)
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Organizer not found");
  return data as Organizer;
}

export async function getProfileById(id: string) {
  const { data, error } = await db()
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Profile | null) ?? null;
}

export async function listActiveEventsForAdmin() {
  const { data, error } = await db()
    .from("events")
    .select("*, organizers(*)")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as Array<ContestEvent & { organizers?: Organizer }>).map(
    mapEvent,
  );
}

export async function uploadNomineePhoto(
  path: string,
  bytes: Buffer,
  contentType: string,
) {
  const { error } = await db().storage.from("nominee-photos").upload(path, bytes, {
    contentType,
    upsert: true,
  });
  if (error) throw new Error(error.message);
  const { data } = db().storage.from("nominee-photos").getPublicUrl(path);
  return data.publicUrl;
}

export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
) {
  const now = Date.now();
  const { data: existing } = await db()
    .from("rate_limits")
    .select("*")
    .eq("key", key)
    .maybeSingle();

  if (!existing || new Date(existing.reset_at).getTime() < now) {
    const resetAt = new Date(now + windowMs).toISOString();
    await db().from("rate_limits").upsert({
      key,
      count: 1,
      reset_at: resetAt,
    });
    return true;
  }

  if (existing.count >= limit) return false;

  await db()
    .from("rate_limits")
    .update({ count: existing.count + 1 })
    .eq("key", key);
  return true;
}
