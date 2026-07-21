import { notFound } from "next/navigation";
import { PageBack } from "@/components/layout/page-back";
import {
  categoryResults,
  getCategory,
  getEventBySlug,
} from "@/lib/data";

export default async function CategoryResultsPage({
  params,
}: {
  params: Promise<{ slug: string; categorySlug: string }>;
}) {
  const { slug, categorySlug } = await params;
  const event = await getEventBySlug(slug);
  if (!event || event.status === "draft") notFound();
  if (!event.show_live_results) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <PageBack />
        <h1 className="text-2xl font-bold text-white">Live results disabled</h1>
        <p className="mt-2 text-slate-400">
          The organizer has hidden live results for this contest.
        </p>
      </div>
    );
  }

  const category = await getCategory(event.id, categorySlug);
  if (!category) notFound();
  const results = await categoryResults(category.id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <PageBack />
      <h1 className="text-3xl font-bold text-white">{category.name} results</h1>
      <p className="mt-1 text-sm text-slate-400">
        Refreshes on page load · {event.title}
      </p>
      <div className="mt-8 space-y-3">
        {results.map((nominee, index) => (
          <div
            key={nominee.id}
            className="rounded-2xl border border-white/10 bg-white/5 p-4"
          >
            <div className="mb-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-400/20 font-semibold text-amber-200">
                  {index + 1}
                </span>
                <div>
                  <p className="font-medium text-white">{nominee.name}</p>
                  <p className="font-mono text-xs text-slate-400">
                    {nominee.code}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold text-white">{nominee.vote_count}</p>
                <p className="text-xs text-slate-400">{nominee.percentage}%</p>
              </div>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500"
                style={{ width: `${nominee.percentage}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
