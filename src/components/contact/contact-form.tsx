"use client";

import { useState } from "react";

const SUPPORT_EMAIL = "ramseyappiah21@gmail.com";

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  if (sent) {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-emerald-100">
        <h2 className="font-semibold">Opening your email app…</h2>
        <p className="mt-1 text-sm text-emerald-200/80">
          Your message was prepared in your email app addressed to{" "}
          <span className="font-medium">{SUPPORT_EMAIL}</span>. Just press send.
          If nothing opened, email us directly at{" "}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="underline hover:text-white"
          >
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <form
      className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-6"
      onSubmit={(event) => {
        event.preventDefault();
        setLoading(true);
        const data = new FormData(event.currentTarget);
        const name = String(data.get("name") ?? "").trim();
        const email = String(data.get("email") ?? "").trim();
        const subject = String(data.get("subject") ?? "General enquiry");
        const message = String(data.get("message") ?? "").trim();

        const body = `Name: ${name}\nEmail: ${email}\n\n${message}`;
        const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
          `[ArkJoy Vote] ${subject}`,
        )}&body=${encodeURIComponent(body)}`;

        window.location.href = mailto;
        setLoading(false);
        setSent(true);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-slate-300">
          Full name
          <input
            name="name"
            required
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2.5 text-white outline-none ring-amber-400 focus:ring-2"
          />
        </label>
        <label className="text-sm text-slate-300">
          Email
          <input
            name="email"
            type="email"
            required
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2.5 text-white outline-none ring-amber-400 focus:ring-2"
          />
        </label>
      </div>
      <label className="block text-sm text-slate-300">
        Subject
        <select
          name="subject"
          className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2.5 text-white outline-none ring-amber-400 focus:ring-2"
        >
          <option>General enquiry</option>
          <option>Organizer support</option>
          <option>Payment or voting issue</option>
          <option>Partnership</option>
        </select>
      </label>
      <label className="block text-sm text-slate-300">
        Message
        <textarea
          name="message"
          required
          rows={6}
          className="mt-1.5 w-full resize-y rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2.5 text-white outline-none ring-amber-400 focus:ring-2"
        />
      </label>
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-amber-400 px-4 py-3 font-semibold text-[#0b1220] hover:bg-amber-300 disabled:opacity-60"
      >
        {loading ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
