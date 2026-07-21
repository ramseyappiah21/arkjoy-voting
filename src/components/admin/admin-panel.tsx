"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatGhs } from "@/lib/utils";

type IssuedCredentials = {
  public_event_code: string;
  pin: string;
} | null;

export function AdminPanel({
  stats,
  events,
  payments,
  organizers,
  defaultCommission,
}: {
  stats: {
    events: number;
    organizers: number;
    payments: number;
    successfulPayments: number;
    grossRevenue: number;
    platformFees: number;
    votesCast: number;
  };
  events: Array<{
    id: string;
    title: string;
    status: string;
    slug: string;
    public_event_code: string;
    voting_open: boolean;
    organizer: {
      id: string;
      business_name: string;
      phone: string | null;
      email: string | null;
      settlement_bank: string | null;
      settlement_account_number: string | null;
      paystack_subaccount_code: string | null;
      is_verified: boolean;
    };
    categories: Array<{
      id: string;
      name: string;
      code: string;
      price_per_vote: number;
    }>;
  }>;
  organizers: Array<{
    id: string;
    business_name: string;
    phone: string | null;
    paystack_subaccount_code: string | null;
    is_verified: boolean;
  }>;
  payments: Array<{
    id: string;
    reference: string;
    status: string;
    total_amount: number;
    platform_fee: number;
    created_at: string;
  }>;
  defaultCommission: number;
}) {
  const router = useRouter();
  const [commission, setCommission] = useState(defaultCommission);
  const [message, setMessage] = useState<string | null>(null);
  const [issued, setIssued] = useState<IssuedCredentials>(null);
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);

  async function adminAction(payload: Record<string, unknown>) {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as {
      ok: boolean;
      error?: string;
      data?: {
        credentials?: { public_event_code: string; pin: string };
      };
    };
    if (!json.ok) {
      setMessage(json.error ?? "Failed");
      return json;
    }
    if (json.data?.credentials) {
      setIssued(json.data.credentials);
      setMessage("Credentials ready — copy and send to the organizer once.");
    } else {
      setMessage("Updated");
    }
    router.refresh();
    return json;
  }

  async function deleteEvent(event: {
    id: string;
    title: string;
    voting_open: boolean;
  }) {
    if (event.voting_open) {
      setMessage("The organizer must close voting before deletion.");
      return;
    }
    const confirmed = window.confirm(
      `Confirm you have contacted the organizer and they agreed to delete “${event.title}”. This removes the event from public and organizer views.`,
    );
    if (!confirmed) return;

    setDeletingEventId(event.id);
    const result = await adminAction({
      action: "delete_event",
      eventId: event.id,
      confirmedOrganizerContact: true,
    });
    setDeletingEventId(null);
    if (result.ok) setMessage("Event deleted. Financial audit records were retained.");
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Events" value={String(stats.events)} />
        <Stat label="Organizers" value={String(stats.organizers)} />
        <Stat label="Votes cast" value={String(stats.votesCast)} />
        <Stat label="Platform fees" value={formatGhs(stats.platformFees)} />
      </div>

      {issued ? (
        <section className="rounded-2xl border border-amber-400/40 bg-amber-400/10 p-5">
          <h2 className="text-lg font-semibold text-amber-100">
            Hand these to the organizer (shown once)
          </h2>
          <p className="mt-3 font-mono text-sm text-white">
            Event ID: <strong>{issued.public_event_code}</strong>
          </p>
          <p className="mt-1 font-mono text-sm text-white">
            PIN: <strong>{issued.pin}</strong>
          </p>
          <p className="mt-3 text-xs text-amber-100/70">
            The PIN is hashed after this. If lost, reset credentials from the
            event list below.
          </p>
          <button
            type="button"
            onClick={() => setIssued(null)}
            className="mt-4 rounded-lg bg-white/10 px-3 py-1.5 text-sm text-white"
          >
            Dismiss
          </button>
        </section>
      ) : null}

      <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 className="mb-3 text-lg font-semibold text-white">
          Create event + issue Event ID
        </h2>
        <p className="mb-4 text-sm text-slate-400">
          Only the platform admin creates events. Organizers receive an Event ID
          and PIN to manage that contest.
        </p>
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            void adminAction({
              action: "create_event",
              title: fd.get("title"),
              description: fd.get("description"),
              businessName: fd.get("businessName"),
              organizerEmail: fd.get("organizerEmail"),
              phone: fd.get("phone"),
              settlementBank: fd.get("settlementBank"),
              settlementAccountNumber: fd.get("settlementAccountNumber"),
              subaccountCode: fd.get("subaccountCode"),
            });
            e.currentTarget.reset();
          }}
        >
          <input
            name="title"
            required
            placeholder="Event title"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-white sm:col-span-2"
          />
          <textarea
            name="description"
            placeholder="Description"
            rows={3}
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-white sm:col-span-2"
          />
          <input
            name="businessName"
            required
            placeholder="Organizer business name"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-white"
          />
          <input
            name="organizerEmail"
            type="email"
            placeholder="Organizer email"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-white"
          />
          <input
            name="phone"
            placeholder="Organizer phone / MoMo"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-white"
          />
          <input
            name="settlementBank"
            placeholder="Settlement bank code (e.g. MTN)"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-white"
          />
          <input
            name="settlementAccountNumber"
            placeholder="Settlement account / MoMo number"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-white"
          />
          <input
            name="subaccountCode"
            placeholder="Existing Paystack subaccount (optional)"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-white sm:col-span-2"
          />
          <button className="rounded-xl bg-amber-400 px-4 py-2 font-semibold text-[#0b1220] sm:col-span-2">
            Create event & generate credentials
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 className="mb-3 text-lg font-semibold text-white">
          Default commission
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="number"
            min={0}
            max={100}
            value={commission}
            onChange={(e) => setCommission(Number(e.target.value))}
            className="w-28 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-white"
          />
          <button
            onClick={() =>
              void adminAction({
                action: "set_commission",
                commissionPercent: commission,
              })
            }
            className="rounded-xl bg-amber-400 px-4 py-2 font-semibold text-[#0b1220]"
          >
            Save %
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Event moderation & credentials
        </h2>
        <div className="space-y-3">
          {events.map((event) => (
            <div
              key={event.id}
              className="rounded-xl border border-white/10 bg-black/20 px-4 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-white">{event.title}</p>
                  <p className="text-xs text-slate-400">
                    {event.status} · Event ID{" "}
                    <span className="font-mono text-amber-200">
                      {event.public_event_code}
                    </span>
                    {" · "}Voting: {event.voting_open ? "open" : "closed"}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-400">
                      Enquire with {event.organizer.business_name}:
                    </span>
                    {event.organizer.phone ? (
                      <a
                        href={`tel:${event.organizer.phone.replace(/\s/g, "")}`}
                        className="text-sky-300 hover:text-sky-200"
                      >
                        Call {event.organizer.phone}
                      </a>
                    ) : null}
                    {event.organizer.email ? (
                      <a
                        href={`mailto:${event.organizer.email}?subject=${encodeURIComponent(`Event deletion enquiry: ${event.title}`)}`}
                        className="text-sky-300 hover:text-sky-200"
                      >
                        Email organizer
                      </a>
                    ) : null}
                    {!event.organizer.phone && !event.organizer.email ? (
                      <span className="text-rose-300">
                        No contact details recorded
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() =>
                      void adminAction({
                        action: "set_event_status",
                        eventId: event.id,
                        status: "live",
                      })
                    }
                    className="rounded-lg bg-emerald-500/20 px-3 py-1 text-sm text-emerald-200"
                  >
                    Live
                  </button>
                  <button
                    onClick={() =>
                      void adminAction({
                        action: "set_event_status",
                        eventId: event.id,
                        status: "suspended",
                      })
                    }
                    className="rounded-lg bg-rose-500/20 px-3 py-1 text-sm text-rose-200"
                  >
                    Suspend
                  </button>
                  <button
                    onClick={() =>
                      void adminAction({
                        action: "issue_credentials",
                        eventId: event.id,
                      })
                    }
                    className="rounded-lg bg-amber-400/20 px-3 py-1 text-sm text-amber-100"
                  >
                    Reset ID + PIN
                  </button>
                  <button
                    type="button"
                    disabled={event.voting_open || deletingEventId === event.id}
                    title={
                      event.voting_open
                        ? "Organizer must close voting first"
                        : "Contact the organizer before deleting"
                    }
                    onClick={() => void deleteEvent(event)}
                    className="rounded-lg bg-rose-500/20 px-3 py-1 text-sm text-rose-200 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {deletingEventId === event.id
                      ? "Deleting…"
                      : "Delete event"}
                  </button>
                </div>
              </div>
              {event.categories.length > 0 ? (
                <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Vote prices
                  </p>
                  {event.categories.map((category) => (
                    <form
                      key={category.id}
                      className="flex flex-wrap items-center gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const data = new FormData(e.currentTarget);
                        void adminAction({
                          action: "set_category_price",
                          categoryId: category.id,
                          pricePerVote: Number(data.get("price")),
                        });
                      }}
                    >
                      <span className="min-w-44 flex-1 text-sm text-slate-200">
                        {category.code} · {category.name}
                      </span>
                      <label className="flex items-center gap-2 text-sm text-slate-400">
                        GH₵
                        <input
                          name="price"
                          type="number"
                          min="0.01"
                          step="0.01"
                          defaultValue={category.price_per_vote}
                          className="w-24 rounded-lg border border-white/10 bg-[#0b1220] px-2 py-1.5 text-white"
                        />
                      </label>
                      <button className="rounded-lg bg-sky-500/20 px-3 py-1.5 text-sm text-sky-200">
                        Update price
                      </button>
                    </form>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Organizers & Paystack splits
        </h2>
        <p className="mb-4 text-sm text-slate-400">
          Voting stays blocked until an organizer has a verified Paystack
          subaccount. Create one from their bank/MoMo details or paste an
          existing code.
        </p>
        <ul className="space-y-3 text-sm text-slate-200">
          {organizers.map((o) => (
            <li
              key={o.id}
              className="rounded-xl border border-white/10 bg-black/20 px-4 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-white">{o.business_name}</p>
                  <p className="text-xs text-slate-400">
                    {o.phone ? `${o.phone} · ` : ""}
                    {o.is_verified && o.paystack_subaccount_code
                      ? `Verified · ${o.paystack_subaccount_code}`
                      : "Settlement not configured"}
                  </p>
                </div>
              </div>
              <form
                className="mt-3 grid gap-2 sm:grid-cols-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget);
                  void adminAction({
                    action: "create_subaccount",
                    organizerId: o.id,
                    settlementBank: data.get("settlementBank"),
                    settlementAccountNumber: data.get("settlementAccountNumber"),
                    subaccountCode: data.get("subaccountCode") || undefined,
                  });
                }}
              >
                <input
                  name="settlementBank"
                  required
                  placeholder="Bank code / MTN"
                  className="rounded-lg border border-white/10 bg-[#0b1220] px-2 py-1.5 text-white"
                />
                <input
                  name="settlementAccountNumber"
                  required
                  placeholder="Account / MoMo number"
                  className="rounded-lg border border-white/10 bg-[#0b1220] px-2 py-1.5 text-white"
                />
                <input
                  name="subaccountCode"
                  placeholder="Or paste existing ACCT_…"
                  className="rounded-lg border border-white/10 bg-[#0b1220] px-2 py-1.5 text-white"
                />
                <button className="rounded-lg bg-amber-400/90 px-3 py-1.5 font-medium text-[#0b1220] sm:col-span-3">
                  {o.is_verified ? "Update subaccount" : "Create / verify subaccount"}
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Transaction audit
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-slate-400">
              <tr>
                <th className="py-2">Reference</th>
                <th>Status</th>
                <th>Amount</th>
                <th>Fee</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-t border-white/10 text-slate-200">
                  <td className="py-2 font-mono text-xs">{p.reference}</td>
                  <td>{p.status}</td>
                  <td>{formatGhs(p.total_amount)}</td>
                  <td>{formatGhs(p.platform_fee)}</td>
                  <td>{new Date(p.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {message ? <p className="text-sm text-amber-200">{message}</p> : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <p className="text-xs uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}
