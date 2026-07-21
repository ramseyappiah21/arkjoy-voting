"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatGhs } from "@/lib/utils";

type CategoryRow = {
  id: string;
  name: string;
  code: string;
  price_per_vote: number;
  nominee_count?: number;
};

type EventRow = {
  id: string;
  title: string;
  status: string;
  slug: string;
  show_live_results: boolean;
  nominations_open: boolean;
  voting_open: boolean;
  categories: CategoryRow[];
};

export function OrganizerActions({ events }: { events: EventRow[] }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: string, payload: Record<string, unknown>) {
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/organizer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...payload }),
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    setBusy(false);
    if (!json.ok) {
      setMessage(json.error ?? "Failed");
      return;
    }
    setMessage("Saved");
    router.refresh();
  }

  return (
    <div className="space-y-8">
      {events.map((event) => (
        <section
          key={event.id}
          className="rounded-2xl border border-white/10 bg-white/5 p-5"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-semibold text-white">{event.title}</h3>
              <p className="text-sm text-slate-400">
                Status: {event.status}
                {" · "}
                Nominations: {event.nominations_open ? "open" : "closed"}
                {" · "}
                Voting: {event.voting_open ? "open" : "closed"}
                {event.status !== "draft" ? (
                  <>
                    {" "}
                    ·{" "}
                    <a className="text-amber-300" href={`/events/${event.slug}`}>
                      Open public page
                    </a>
                  </>
                ) : null}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                disabled={busy}
                onClick={() =>
                  void run("update_event", { eventId: event.id, status: "live" })
                }
                className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-sm text-emerald-200"
              >
                Publish live
              </button>
              <button
                disabled={busy}
                onClick={() =>
                  void run("update_event", {
                    eventId: event.id,
                    nominationsOpen: !event.nominations_open,
                  })
                }
                className="rounded-lg bg-violet-500/20 px-3 py-1.5 text-sm text-violet-200"
              >
                {event.nominations_open
                  ? "Close nominations"
                  : "Open nominations"}
              </button>
              <button
                disabled={busy}
                onClick={() =>
                  void run("update_event", {
                    eventId: event.id,
                    votingOpen: !event.voting_open,
                  })
                }
                className="rounded-lg bg-orange-500/20 px-3 py-1.5 text-sm text-orange-200"
              >
                {event.voting_open ? "Close voting" : "Open voting"}
              </button>
              <button
                disabled={busy}
                onClick={() =>
                  void run("update_event", {
                    eventId: event.id,
                    showLiveResults: !event.show_live_results,
                  })
                }
                className="rounded-lg bg-sky-500/20 px-3 py-1.5 text-sm text-sky-200"
              >
                {event.show_live_results ? "Hide results" : "Show results"}
              </button>
            </div>
          </div>

          <form
            className="mb-5 grid gap-2 sm:grid-cols-4"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              void run("create_category", {
                eventId: event.id,
                name: fd.get("name"),
                code: fd.get("code"),
                pricePerVote: Number(fd.get("price") || 1),
              });
              e.currentTarget.reset();
            }}
          >
            <input
              name="name"
              required
              placeholder="Category name"
              className="rounded-lg border border-white/10 bg-black/30 px-2 py-2 text-sm text-white sm:col-span-2"
            />
            <input
              name="code"
              required
              placeholder="Code e.g. BAR"
              className="rounded-lg border border-white/10 bg-black/30 px-2 py-2 text-sm text-white"
            />
            <input
              name="price"
              type="number"
              step="0.01"
              defaultValue={1}
              className="rounded-lg border border-white/10 bg-black/30 px-2 py-2 text-sm text-white"
            />
            <button className="rounded-lg bg-white/10 px-3 py-2 text-sm text-white sm:col-span-4">
              Add category
            </button>
          </form>

          <div className="space-y-4">
            {event.categories.map((category) => (
              <div
                key={category.id}
                className="rounded-xl border border-white/10 bg-black/20 p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-white">
                      {category.name}{" "}
                      <span className="font-mono text-xs text-amber-300">
                        {category.code}
                      </span>
                    </p>
                    <p className="text-xs text-slate-400">
                      {formatGhs(Number(category.price_per_vote))} / vote ·{" "}
                      {category.nominee_count ?? 0} nominees
                    </p>
                  </div>
                </div>
                <form
                  className="grid gap-2 sm:grid-cols-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    void run("create_nominee", {
                      categoryId: category.id,
                      name: fd.get("name"),
                      code: fd.get("code"),
                      bio: fd.get("bio"),
                    });
                    e.currentTarget.reset();
                  }}
                >
                  <input
                    name="name"
                    required
                    placeholder="Nominee name"
                    className="rounded-lg border border-white/10 bg-black/30 px-2 py-2 text-sm text-white"
                  />
                  <input
                    name="code"
                    required
                    placeholder="Code e.g. SB03"
                    className="rounded-lg border border-white/10 bg-black/30 px-2 py-2 text-sm text-white"
                  />
                  <input
                    name="bio"
                    placeholder="Short bio"
                    className="rounded-lg border border-white/10 bg-black/30 px-2 py-2 text-sm text-white"
                  />
                  <button
                    disabled={busy}
                    className="rounded-lg bg-amber-400/90 px-3 py-2 text-sm font-medium text-[#0b1220] sm:col-span-3"
                  >
                    Add nominee to {category.code}
                  </button>
                </form>
              </div>
            ))}
          </div>
        </section>
      ))}

      {message ? <p className="text-sm text-amber-200">{message}</p> : null}
    </div>
  );
}
