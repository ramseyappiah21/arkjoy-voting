import Link from "next/link";
import { listPublicEvents } from "@/lib/data";

export default async function ResultsIndexPage() {
  const events = (await listPublicEvents()).filter((e) => e.show_live_results);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold text-white">Live results</h1>
      <p className="mt-2 text-slate-400">
        Contests where organizers have enabled public tallies.
      </p>
      <div className="mt-8 space-y-3">
        {events.map((event) => (
          <Link
            key={event.id}
            href={`/events/${event.slug}`}
            className="block rounded-2xl border border-white/10 bg-white/5 px-5 py-4 hover:border-amber-400/40"
          >
            <p className="font-semibold text-white">{event.title}</p>
            <p className="text-sm text-slate-400">
              {event.organizer?.business_name} · {event.status}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
