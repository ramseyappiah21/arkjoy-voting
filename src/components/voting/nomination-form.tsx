"use client";

import { useState } from "react";

export function NominationForm({
  eventId,
  categories,
}: {
  eventId: string;
  categories: Array<{ id: string; name: string; code: string }>;
}) {
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);

  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-emerald-100">
        Nomination submitted. The organizer will review it shortly.
      </div>
    );
  }

  return (
    <form
      className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        const fd = new FormData(e.currentTarget);
        const res = await fetch("/api/nominations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventId,
            categoryId: fd.get("categoryId") || undefined,
            fullName: fd.get("fullName"),
            email: fd.get("email"),
            phone: fd.get("phone"),
            bio: fd.get("bio"),
            photoDataUrl,
          }),
        });
        const json = (await res.json()) as { ok: boolean; error?: string };
        setLoading(false);
        if (!json.ok) {
          setError(json.error ?? "Failed");
          return;
        }
        setDone(true);
      }}
    >
      <select
        name="categoryId"
        className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2.5 text-white"
        defaultValue=""
      >
        <option value="">Any / general category</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.code} — {c.name}
          </option>
        ))}
      </select>
      <input
        name="fullName"
        required
        placeholder="Nominee full name"
        className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2.5 text-white"
      />
      <div className="rounded-xl border border-dashed border-white/15 bg-black/20 p-4">
        <label
          htmlFor="nominee-photo"
          className="block cursor-pointer text-sm text-slate-300"
        >
          Nominee picture
          <span className="mt-1 block text-xs text-slate-500">
            JPEG, PNG, or WebP. Maximum 1.5 MB.
          </span>
        </label>
        <div className="mt-3 flex items-center gap-4">
          {photoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoDataUrl}
              alt="Nominee preview"
              className="h-24 w-24 rounded-xl object-cover object-top"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-xl bg-white/5 text-xs text-slate-500">
              No photo
            </div>
          )}
          <input
            id="nominee-photo"
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="min-w-0 flex-1 text-sm text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-400 file:px-3 file:py-2 file:font-medium file:text-[#0b1220]"
            onChange={(event) => {
              const file = event.target.files?.[0];
              setError(null);
              if (!file) {
                setPhotoDataUrl(null);
                return;
              }
              if (file.size > 1_500_000) {
                event.target.value = "";
                setPhotoDataUrl(null);
                setError("Photo must be smaller than 1.5 MB");
                return;
              }
              const reader = new FileReader();
              reader.onload = () => setPhotoDataUrl(String(reader.result));
              reader.onerror = () => setError("Could not read the selected photo");
              reader.readAsDataURL(file);
            }}
          />
        </div>
      </div>
      <input
        name="email"
        type="email"
        required
        placeholder="Contact email *"
        className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2.5 text-white"
      />
      <input
        name="phone"
        type="tel"
        required
        placeholder="Phone number *"
        className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2.5 text-white"
      />
      <textarea
        name="bio"
        rows={4}
        required
        minLength={10}
        placeholder="Why should they be nominated? *"
        className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2.5 text-white"
      />
      <p className="text-xs text-slate-500">
        * Email, phone, and reason for nomination are required. Photo is optional.
      </p>
      {error ? (
        <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      ) : null}
      <button
        disabled={loading}
        className="w-full rounded-xl bg-amber-400 px-4 py-3 font-semibold text-[#0b1220] disabled:opacity-60"
      >
        {loading ? "Submitting…" : "Submit nomination"}
      </button>
    </form>
  );
}
