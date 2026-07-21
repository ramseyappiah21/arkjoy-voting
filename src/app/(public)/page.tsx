import { EventCard } from "@/components/voting/event-card";
import { listPublicEvents } from "@/lib/data";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const events = await listPublicEvents(q);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <section className="mb-10 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-950/80 via-[#0b1220] to-amber-950/40 p-8 sm:p-12">
        <p className="mb-3 text-sm font-medium uppercase tracking-[0.2em] text-amber-300">
          Ghana · Mobile Money · Cards
        </p>
        <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-5xl">
          Vote for your favourites. Support organizers with every payment.
        </h1>
        <p className="mt-4 max-w-xl text-slate-300">
          ArkJoy Vote powers paid contest voting with Paystack split settlements,
          nominee codes, and organizer-controlled live results.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="#events"
            className="rounded-xl bg-amber-400 px-5 py-3 font-semibold text-[#0b1220]"
          >
            Browse contests
          </a>
          <a
            href="/contact"
            className="rounded-xl border border-white/20 px-5 py-3 font-medium text-white hover:bg-white/10"
          >
            Contact to organize
          </a>
        </div>
        <form className="mt-8 flex max-w-lg gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search events…"
            className="flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none ring-amber-400 focus:ring-2"
          />
          <button
            type="submit"
            className="rounded-xl bg-amber-400 px-5 py-3 font-semibold text-[#0b1220]"
          >
            Search
          </button>
        </form>
      </section>

      <div id="events" className="mb-4 flex items-end justify-between">
        <h2 className="text-xl font-semibold text-white">Active contests</h2>
        <p className="text-sm text-slate-400">{events.length} events</p>
      </div>

      {events.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-slate-400">
          No events match your search.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
