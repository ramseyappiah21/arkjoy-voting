import Link from "next/link";
import type { ContestEvent } from "@/types/database";
import { cn } from "@/lib/utils";

const statusStyles: Record<string, string> = {
  live: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
  scheduled: "bg-sky-500/15 text-sky-300 ring-sky-500/30",
  ended: "bg-slate-500/15 text-slate-300 ring-slate-500/30",
  suspended: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
  draft: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
};

export function EventCard({ event }: { event: ContestEvent }) {
  const title = event.title?.trim() || "Untitled event";
  const initials = title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase() || "EV";

  return (
    <Link
      href={`/events/${event.slug}`}
      className="group overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:border-amber-400/40 hover:bg-white/10"
    >
      <div className="flex h-36 items-center justify-center bg-gradient-to-br from-indigo-600/40 via-fuchsia-600/30 to-amber-500/40">
        {event.banner_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.banner_url}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-4xl font-bold text-white/80">{initials}</span>
        )}
      </div>
      <div className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-white group-hover:text-amber-200">
            {title}
          </h3>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-xs ring-1",
              statusStyles[event.status] ?? statusStyles.draft,
            )}
          >
            {event.status}
          </span>
        </div>
        <p className="text-sm text-slate-400">
          {event.organizer?.business_name ?? "Organizer"} ·{" "}
          {event.category_count ?? 0} categories · {event.nominee_count ?? 0}{" "}
          nominees
        </p>
      </div>
    </Link>
  );
}
