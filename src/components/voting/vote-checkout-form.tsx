"use client";

import { useMemo, useState } from "react";
import { formatGhs } from "@/lib/utils";
import type { BulkPackage, Nominee } from "@/types/database";

export function VoteCheckoutForm({
  nominee,
  unitPrice,
  bulkPackages,
}: {
  nominee: Nominee;
  unitPrice: number;
  bulkPackages: BulkPackage[];
}) {
  const [quantity, setQuantity] = useState(1);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = useMemo(() => {
    const bulk = bulkPackages.find((p) => p.vote_count === quantity);
    return bulk ? Number(bulk.price) : quantity * unitPrice;
  }, [bulkPackages, quantity, unitPrice]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nomineeId: nominee.id,
          voteQuantity: quantity,
          email,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        data?: { authorizationUrl: string };
      };
      if (!json.ok || !json.data?.authorizationUrl) {
        throw new Error(json.error || "Checkout failed");
      }
      window.location.href = json.data.authorizationUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-5 rounded-2xl border border-white/10 bg-white/5 p-5"
    >
      <div>
        <label htmlFor="vote-quantity" className="mb-1 block text-sm text-slate-300">
          Number of votes
        </label>
        <input
          id="vote-quantity"
          type="number"
          min={1}
          max={10000}
          value={quantity}
          onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
          className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2.5 text-white outline-none ring-amber-400 focus:ring-2"
        />
      </div>

      {bulkPackages.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {bulkPackages.map((pack) => (
            <button
              key={pack.id}
              type="button"
              onClick={() => setQuantity(pack.vote_count)}
              className={`rounded-full px-3 py-1.5 text-xs ring-1 ${
                quantity === pack.vote_count
                  ? "bg-amber-400 text-[#0b1220] ring-amber-300"
                  : "bg-white/5 text-slate-200 ring-white/15"
              }`}
            >
              {pack.vote_count} votes · {formatGhs(Number(pack.price))}
            </button>
          ))}
        </div>
      ) : null}

      <div>
        <label className="mb-1 block text-sm text-slate-300">
          Email (optional receipt)
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2.5 text-white outline-none ring-amber-400 focus:ring-2"
        />
      </div>

      <div className="rounded-xl bg-black/30 p-4 text-sm text-slate-200">
        <div className="flex justify-between">
          <span>Price / vote</span>
          <span>{formatGhs(unitPrice)}</span>
        </div>
        <div className="mt-1 flex justify-between">
          <span>Votes</span>
          <span>{quantity}</span>
        </div>
        <div className="mt-2 flex justify-between border-t border-white/10 pt-2 text-base font-semibold text-white">
          <span>Total</span>
          <span>{formatGhs(total)}</span>
        </div>
      </div>

      <p className="text-xs text-slate-400">
        Pay with MTN MoMo, Telecel Cash, AirtelTigo Money, or Visa/Mastercard via
        Paystack.
      </p>

      {error ? (
        <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-3 font-semibold text-[#0b1220] disabled:opacity-60"
      >
        {loading ? "Preparing checkout…" : `Pay ${formatGhs(total)}`}
      </button>
    </form>
  );
}
