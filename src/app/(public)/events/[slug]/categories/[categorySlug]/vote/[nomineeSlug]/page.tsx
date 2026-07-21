import Link from "next/link";
import { notFound } from "next/navigation";
import { PageBack } from "@/components/layout/page-back";
import { VoteCheckoutForm } from "@/components/voting/vote-checkout-form";
import {
  getCategory,
  getEventBySlug,
  getNomineeByEventAndSlug,
  getNomineeBySlug,
  listBulkPackages,
} from "@/lib/data";
import { isEventAcceptingVotes } from "@/lib/pricing";

export default async function VotePage({
  params,
}: {
  params: Promise<{ slug: string; categorySlug: string; nomineeSlug: string }>;
}) {
  const { slug, categorySlug, nomineeSlug } = await params;
  const event = await getEventBySlug(slug);
  if (!event || event.status === "draft") notFound();
  const category = await getCategory(event.id, categorySlug);
  if (!category) notFound();
  const nominee =
    (await getNomineeBySlug(category.id, nomineeSlug)) ??
    (await getNomineeByEventAndSlug(event.id, nomineeSlug));
  if (!nominee) notFound();
  const packages = await listBulkPackages(nominee.category_id);
  const accepting = isEventAcceptingVotes({
    status: event.status,
    startsAt: event.starts_at,
    endsAt: event.ends_at,
    votingOpen: event.voting_open,
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <PageBack />
      <div className="mb-6 text-sm text-slate-400">
        <Link href={`/events/${event.slug}`} className="hover:text-white">
          {event.title}
        </Link>{" "}
        /{" "}
        <Link
          href={`/events/${event.slug}/categories/${category.slug}`}
          className="hover:text-white"
        >
          {category.name}
        </Link>
      </div>

      <div className="mb-6 flex gap-5 rounded-2xl border border-white/10 bg-white/5 p-6">
        {nominee.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={nominee.photo_url}
            alt={nominee.name}
            className="h-28 w-28 shrink-0 rounded-xl object-cover object-top"
          />
        ) : null}
        <div>
          <p className="font-mono text-xs text-amber-300">{nominee.code}</p>
          <h1 className="mt-1 text-3xl font-bold text-white">{nominee.name}</h1>
          <p className="mt-2 text-slate-300">{nominee.bio}</p>
        </div>
      </div>

      {accepting ? (
        <VoteCheckoutForm
          nominee={nominee}
          unitPrice={Number(category.price_per_vote)}
          bulkPackages={packages}
        />
      ) : (
        <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-rose-100">
          Voting is closed for this contest.
        </p>
      )}
    </div>
  );
}
