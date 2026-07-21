import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getEventById,
  getNominee,
  getPaymentByReference,
} from "@/lib/data";
import { reconcilePaymentReference } from "@/lib/payments/service";
import { formatGhs } from "@/lib/utils";

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  let payment = await getPaymentByReference(reference);
  if (!payment) notFound();

  // Backup fulfillment if webhook was delayed.
  if (payment.status === "pending") {
    try {
      payment = (await reconcilePaymentReference(reference)) ?? payment;
    } catch {
      // Keep showing pending — webhook may still arrive.
    }
  }

  const nominee = await getNominee(payment.nominee_id);
  const event = await getEventById(payment.event_id);

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div className="rounded-3xl border border-white/10 bg-white/5 p-8 text-center">
        <p
          className={`mb-2 text-sm font-semibold uppercase tracking-wider ${
            payment.status === "success" ? "text-emerald-300" : "text-amber-300"
          }`}
        >
          {payment.status === "success" ? "Payment successful" : payment.status}
        </p>
        <h1 className="text-2xl font-bold text-white">
          {payment.status === "success"
            ? `${payment.vote_quantity} vote${payment.vote_quantity === 1 ? "" : "s"} recorded`
            : "Payment pending"}
        </h1>
        <p className="mt-3 text-slate-300">
          {nominee?.name} ({nominee?.code}) · {event?.title}
        </p>
        <div className="mt-6 space-y-2 rounded-xl bg-black/30 p-4 text-left text-sm text-slate-300">
          <div className="flex justify-between">
            <span>Reference</span>
            <span className="font-mono text-xs text-white">{payment.reference}</span>
          </div>
          <div className="flex justify-between">
            <span>Amount</span>
            <span>{formatGhs(Number(payment.total_amount))}</span>
          </div>
          <div className="flex justify-between">
            <span>Email</span>
            <span>{payment.email ?? "—"}</span>
          </div>
        </div>
        <Link
          href={event ? `/events/${event.slug}` : "/"}
          className="mt-8 inline-flex rounded-xl bg-amber-400 px-5 py-2.5 font-semibold text-[#0b1220]"
        >
          Back to contest
        </Link>
      </div>
    </div>
  );
}
