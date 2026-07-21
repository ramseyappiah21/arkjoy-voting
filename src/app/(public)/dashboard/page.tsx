import { redirect } from "next/navigation";
import {
  getCurrentEventSession,
  getCurrentUser,
} from "@/lib/auth";
import {
  eventSalesTotals,
  getOrganizerById,
  listCategories,
  listNominationsForEvent,
  listSettlementsForEvent,
} from "@/lib/data";
import { OrganizerActions } from "@/components/dashboard/organizer-actions";
import { NominationList } from "@/components/dashboard/nomination-list";
import { formatGhs } from "@/lib/utils";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const eventSession = await getCurrentEventSession();

  if (user?.role === "admin" && !eventSession) {
    redirect("/admin");
  }
  if (!eventSession) {
    redirect("/dashboard/login");
  }

  const organizer = await getOrganizerById(eventSession.organizer_id);
  const categories = await listCategories(eventSession.id);
  const totals = await eventSalesTotals(eventSession.id);
  const settlements = (await listSettlementsForEvent(eventSession.id)).slice(
    0,
    10,
  );
  const nominations = (await listNominationsForEvent(eventSession.id)).slice(
    0,
    20,
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-amber-300">
            Event ID {eventSession.public_event_code}
          </p>
          <h1 className="text-3xl font-bold text-white">{eventSession.title}</h1>
          <p className="mt-1 text-slate-400">
            {organizer?.business_name ?? "Organizer"} · Status:{" "}
            {eventSession.status}
            {organizer?.paystack_subaccount_code
              ? ` · ${organizer.paystack_subaccount_code}`
              : ""}
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Gross sales" value={formatGhs(totals.gross)} />
        <Stat label="Platform fees" value={formatGhs(totals.fees)} />
        <Stat label="Your net" value={formatGhs(totals.net)} />
      </div>

      <div className="mt-10">
        <OrganizerActions
          events={[
            {
              ...eventSession,
              categories,
            },
          ]}
        />
      </div>

      <section className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 className="mb-4 text-lg font-semibold text-white">Nominations</h2>
        <NominationList
          eventId={eventSession.id}
          nominations={nominations}
        />
      </section>

      <section className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Recent settlements
        </h2>
        {settlements.length === 0 ? (
          <p className="text-sm text-slate-400">No settlements yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr>
                  <th className="py-2">When</th>
                  <th>Gross</th>
                  <th>Fee</th>
                  <th>Net</th>
                </tr>
              </thead>
              <tbody>
                {settlements.map((s) => (
                  <tr
                    key={s.id}
                    className="border-t border-white/10 text-slate-200"
                  >
                    <td className="py-2">
                      {new Date(s.created_at).toLocaleString()}
                    </td>
                    <td>{formatGhs(Number(s.gross_amount))}</td>
                    <td>{formatGhs(Number(s.platform_fee))}</td>
                    <td>{formatGhs(Number(s.organizer_amount))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <p className="text-xs uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}
