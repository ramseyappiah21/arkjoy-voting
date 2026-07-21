import Link from "next/link";
import { listNominationEvents } from "@/lib/data";

export default async function NominationsIndexPage() {
  const events = await listNominationEvents();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold text-white">Nominations</h1>
      <p className="mt-2 text-slate-400">
        Submit yourself or someone else for open contests. Organizers review
        pending nominations before adding them as voting nominees.
      </p>
      <div className="mt-8 space-y-3">
        {events.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-slate-400">
            No contests are accepting nominations right now.
          </p>
        ) : (
          events.map((event) => (
            <Link
              key={event.id}
              href={`/nominations/${event.slug}`}
              className="block rounded-2xl border border-white/10 bg-white/5 px-5 py-4 hover:border-amber-400/40"
            >
              <p className="font-semibold text-white">{event.title}</p>
              <p className="text-sm text-slate-400">
                {event.organizer?.business_name} · {event.status}
              </p>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
