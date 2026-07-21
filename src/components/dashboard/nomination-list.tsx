"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type NominationRow = {
  id: string;
  full_name: string;
  email: string;
  bio: string | null;
  photo_url: string | null;
  category_id: string | null;
  status: "pending" | "approved" | "rejected";
};

export function NominationList({
  eventId,
  nominations,
}: {
  eventId: string;
  nominations: NominationRow[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (nominations.length === 0) {
    return <p className="text-sm text-slate-400">No nominations yet.</p>;
  }

  async function approve(nominationId: string) {
    setBusyId(nominationId);
    setError(null);
    const response = await fetch("/api/organizer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "approve_nomination",
        eventId,
        nominationId,
      }),
    });
    const result = (await response.json()) as { ok: boolean; error?: string };
    setBusyId(null);
    if (!result.ok) {
      setError(result.error ?? "Could not approve nomination");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {nominations.map((nomination) => (
        <article
          key={nomination.id}
          className="flex flex-col gap-4 rounded-xl border border-white/10 bg-black/20 p-4 sm:flex-row sm:items-center"
        >
          {nomination.photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={nomination.photo_url}
              alt={`${nomination.full_name} nomination`}
              className="h-24 w-24 shrink-0 rounded-xl object-cover object-top"
            />
          ) : (
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-white/5 text-xl font-semibold text-slate-400">
              {nomination.full_name
                .split(/\s+/)
                .map((part) => part[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-white">
              {nomination.full_name}
            </h3>
            <p className="truncate text-sm text-slate-400">
              {nomination.email}
            </p>
            {nomination.bio ? (
              <p className="mt-1 line-clamp-2 text-sm text-slate-300">
                {nomination.bio}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-xs uppercase text-amber-300">
              {nomination.status}
            </span>
            {nomination.status === "pending" ? (
              <button
                type="button"
                disabled={busyId === nomination.id}
                onClick={() => void approve(nomination.id)}
                className="rounded-lg bg-emerald-500/20 px-3 py-2 text-sm font-medium text-emerald-200 disabled:opacity-50"
              >
                {busyId === nomination.id ? "Approving…" : "Approve nominee"}
              </button>
            ) : null}
          </div>
        </article>
      ))}
      {error ? (
        <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      ) : null}
    </div>
  );
}
