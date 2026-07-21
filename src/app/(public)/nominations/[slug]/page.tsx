import { notFound } from "next/navigation";
import { PageBack } from "@/components/layout/page-back";
import { NominationForm } from "@/components/voting/nomination-form";
import { getEventBySlug, listCategories } from "@/lib/data";
import { isEventAcceptingNominations } from "@/lib/pricing";

export default async function EventNominationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event || event.status === "draft" || event.status === "suspended") {
    notFound();
  }
  const categories = await listCategories(event.id);
  const open = isEventAcceptingNominations({
    status: event.status,
    nominationsOpen: event.nominations_open,
  });

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <PageBack />
      <h1 className="text-3xl font-bold text-white">Nominate</h1>
      <p className="mt-2 text-slate-400">{event.title}</p>
      <div className="mt-8">
        {open ? (
          <NominationForm eventId={event.id} categories={categories} />
        ) : (
          <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-rose-100">
            Nominations are closed for this contest.
          </p>
        )}
      </div>
    </div>
  );
}
