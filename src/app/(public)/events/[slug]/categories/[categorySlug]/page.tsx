import Link from "next/link";
import { notFound } from "next/navigation";
import { PageBack } from "@/components/layout/page-back";
import {
  getCategory,
  getEventBySlug,
  listNominees,
} from "@/lib/data";
import { formatGhs } from "@/lib/utils";

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; categorySlug: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { slug, categorySlug } = await params;
  const { q } = await searchParams;
  const event = await getEventBySlug(slug);
  if (!event || event.status === "draft") notFound();
  const category = await getCategory(event.id, categorySlug);
  if (!category) notFound();
  const nominees = await listNominees(category.id, q);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageBack />
      <div className="mb-6 text-sm text-slate-400">
        <Link href={`/events/${event.slug}`} className="hover:text-white">
          {event.title}
        </Link>{" "}
        / <span className="text-white">{category.name}</span>
      </div>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-amber-300">{category.code}</p>
          <h1 className="text-3xl font-bold text-white">{category.name}</h1>
          <p className="mt-1 text-slate-300">
            {formatGhs(Number(category.price_per_vote))} per vote
          </p>
        </div>
        <form className="flex gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search nominees…"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-white outline-none ring-amber-400 focus:ring-2"
          />
          <button className="rounded-xl bg-white/10 px-4 py-2 text-sm text-white">
            Search
          </button>
        </form>
      </div>

      {event.show_live_results ? (
        <Link
          href={`/events/${event.slug}/categories/${category.slug}/results`}
          className="mb-6 inline-flex text-sm text-sky-300 hover:text-sky-200"
        >
          View category results →
        </Link>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {nominees.map((nominee) => (
          <div
            key={nominee.id}
            className="rounded-2xl border border-white/10 bg-white/5 p-5"
          >
            {nominee.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={nominee.photo_url}
                alt={nominee.name}
                className="mb-4 h-52 w-full rounded-xl object-cover object-top"
              />
            ) : (
              <div className="mb-4 flex h-52 items-center justify-center rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 text-3xl font-bold text-white/70">
                {nominee.name
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)}
              </div>
            )}
            <div className="mb-1 flex items-center justify-between gap-2">
              <h3 className="font-semibold text-white">{nominee.name}</h3>
              <span className="font-mono text-xs text-amber-200">
                {nominee.code}
              </span>
            </div>
            <p className="mb-4 line-clamp-2 text-sm text-slate-400">
              {nominee.bio || "Nominee"}
            </p>
            <Link
              href={`/events/${event.slug}/categories/${category.slug}/vote/${nominee.slug}`}
              className="inline-flex w-full items-center justify-center rounded-xl bg-amber-400 px-4 py-2.5 font-semibold text-[#0b1220]"
            >
              Vote Now
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
