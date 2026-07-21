"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DEMO_EVENT_CODE, DEMO_EVENT_PIN } from "@/lib/demo-credentials";

export default function OrganizerLoginPage() {
  const router = useRouter();
  const [eventCode, setEventCode] = useState(DEMO_EVENT_CODE);
  const [pin, setPin] = useState(DEMO_EVENT_PIN);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "event_login",
        eventCode,
        pin,
      }),
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    setLoading(false);
    if (!json.ok) {
      setError(json.error ?? "Login failed");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="text-3xl font-bold text-white">Organizer dashboard</h1>
      <p className="mt-2 text-sm text-slate-400">
        Enter the Event ID and PIN issued by the ArkJoy admin. No account signup
        required.
      </p>
      <p className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-xs text-amber-100">
        Demo: Event ID <code>{DEMO_EVENT_CODE}</code> · PIN{" "}
        <code>{DEMO_EVENT_PIN}</code>
      </p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div>
          <label
            htmlFor="event-code"
            className="mb-1 block text-sm text-slate-300"
          >
            Event ID
          </label>
          <input
            id="event-code"
            value={eventCode}
            onChange={(e) => setEventCode(e.target.value.toUpperCase())}
            placeholder="SEA26-7QK4"
            className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 font-mono uppercase tracking-wider text-white outline-none ring-amber-400 focus:ring-2"
            required
          />
        </div>
        <div>
          <label htmlFor="event-pin" className="mb-1 block text-sm text-slate-300">
            PIN
          </label>
          <input
            id="event-pin"
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="6-digit PIN"
            className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none ring-amber-400 focus:ring-2"
            required
          />
        </div>
        {error ? (
          <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-sm text-rose-200">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-amber-400 px-4 py-3 font-semibold text-[#0b1220] disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Open dashboard"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Need an Event ID?{" "}
        <Link href="/contact" className="text-slate-300 hover:text-white">
          Contact us
        </Link>
      </p>
    </div>
  );
}
