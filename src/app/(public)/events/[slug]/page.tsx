import Link from "next/link";
import { notFound } from "next/navigation";
import { PageBack } from "@/components/layout/page-back";
import { getEventBySlug, listCategories } from "@/lib/data";
import { formatGhs } from "@/lib/utils";
import { resolveEventStatus } from "@/lib/pricing";

export default async function EventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event || event.status === "draft") notFound();

  const status = resolveEventStatus({
    status: event.status,
    startsAt: event.starts_at,
    endsAt: event.ends_at,
  });
  const categories = await listCategories(event.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageBack />
      <div className="mb-8 overflow-hidden rounded-3xl border border-white/10 bg-white/5">
        <div className="h-40 bg-gradient-to-r from-violet-700/50 via-fuchsia-600/40 to-amber-500/40 sm:h-52" />
        <div className="space-y-3 p-6">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold text-white">{event.title}</h1>
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs text-emerald-300 ring-1 ring-emerald-500/30">
              {status === "live" ? "Voting Ongoing" : status}
            </span>
          </div>
          <p className="max-w-3xl text-slate-300">{event.description}</p>
          <p className="text-sm text-slate-400">
            Organized by {event.organizer?.business_name} ·{" "}
            {event.category_count} categories · {event.nominee_count} nominees
          </p>
        </div>
      </div>

      <h2 className="mb-4 text-xl font-semibold text-white">Categories</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/events/${event.slug}/categories/${category.slug}`}
            className="rounded-2xl border border-white/10 bg-white/5 p-5 transition hover:border-amber-400/40 hover:bg-white/10"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-xs text-amber-200">
                {category.code}
              </span>
              <span className="text-sm text-slate-400">
                {category.nominee_count} nominees
              </span>
            </div>
            <h3 className="text-lg font-semibold text-white">{category.name}</h3>
            <p className="mt-2 text-sm text-slate-300">
              {formatGhs(Number(category.price_per_vote))} per vote
            </p>
            {event.show_live_results ? (
              <p className="mt-3 text-xs text-sky-300">View results available</p>
            ) : null}
          </Link>
        ))}
      </div>
    </div>
  );
}
