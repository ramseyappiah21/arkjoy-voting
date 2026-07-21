import { redirect } from "next/navigation";
import { AdminPanel } from "@/components/admin/admin-panel";
import { getCurrentUser } from "@/lib/auth";
import {
  adminStats,
  getDefaultCommissionPublic,
  getOrganizerById,
  getProfileById,
  listActiveEventsForAdmin,
  listAllPayments,
  listCategories,
  listOrganizers,
} from "@/lib/data";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "admin") redirect("/admin/login");

  const stats = await adminStats();
  const activeEvents = await listActiveEventsForAdmin();
  const events = await Promise.all(
    activeEvents.map(async (event) => {
      const organizer = await getOrganizerById(event.organizer_id);
      const profile = organizer
        ? await getProfileById(organizer.user_id)
        : null;
      const categories = await listCategories(event.id);

      return {
        id: event.id,
        title: event.title,
        status: event.status,
        slug: event.slug,
        public_event_code: event.public_event_code,
        voting_open: event.voting_open,
        organizer: {
          id: organizer?.id ?? event.organizer_id,
          business_name: organizer?.business_name ?? "Unknown organizer",
          phone: organizer?.phone ?? null,
          email: profile?.email ?? null,
          settlement_bank: organizer?.settlement_bank ?? null,
          settlement_account_number:
            organizer?.settlement_account_number ?? null,
          paystack_subaccount_code:
            organizer?.paystack_subaccount_code ?? null,
          is_verified: organizer?.is_verified ?? false,
        },
        categories: categories.map((category) => ({
          id: category.id,
          name: category.name,
          code: category.code,
          price_per_vote: Number(category.price_per_vote),
        })),
      };
    }),
  );
  const payments = (await listAllPayments()).slice(0, 50);
  const organizers = (await listOrganizers()).map((o) => ({
    id: o.id,
    business_name: o.business_name,
    phone: o.phone,
    paystack_subaccount_code: o.paystack_subaccount_code,
    is_verified: o.is_verified,
  }));
  const defaultCommission = await getDefaultCommissionPublic();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-bold text-white">Platform admin</h1>
      <p className="mt-1 text-slate-400">
        Create events, issue Event IDs, configure Paystack splits, and audit
        payments.
      </p>
      <div className="mt-8">
        <AdminPanel
          stats={stats}
          events={events}
          organizers={organizers}
          payments={payments}
          defaultCommission={defaultCommission}
        />
      </div>
    </div>
  );
}
