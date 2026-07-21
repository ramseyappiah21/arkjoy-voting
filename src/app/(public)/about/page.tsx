import { BarChart3, ShieldCheck, Smartphone, WalletCards } from "lucide-react";

const values = [
  {
    icon: ShieldCheck,
    title: "Voting integrity",
    text: "Verified payments, idempotent vote allocation, and auditable transaction records protect every result.",
  },
  {
    icon: WalletCards,
    title: "Made for Ghana",
    text: "Mobile Money and card payments are processed through Paystack, with automatic organizer settlements.",
  },
  {
    icon: Smartphone,
    title: "Mobile first",
    text: "Fast, accessible voting flows work smoothly on phones, where most supporters cast their votes.",
  },
  {
    icon: BarChart3,
    title: "Clear reporting",
    text: "Organizers can manage contests, follow sales, and decide when live results are visible.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-950/80 via-white/5 to-amber-950/40 p-8 sm:p-12">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-amber-300">
          About ArkJoy Vote
        </p>
        <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight text-white sm:text-5xl">
          Fair, simple paid voting for contests that matter.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
          ArkJoy Vote helps event organizers run credible digital contests while
          giving supporters a quick and secure way to back their favourite
          nominees.
        </p>
      </section>

      <section className="mt-10 grid gap-4 sm:grid-cols-2">
        {values.map(({ icon: Icon, title, text }) => (
          <div
            key={title}
            className="rounded-2xl border border-white/10 bg-white/5 p-6"
          >
            <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
              <Icon className="h-5 w-5" />
            </span>
            <h2 className="text-lg font-semibold text-white">{title}</h2>
            <p className="mt-2 leading-7 text-slate-400">{text}</p>
          </div>
        ))}
      </section>

      <section className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-6">
        <h2 className="text-2xl font-semibold text-white">How it works</h2>
        <ol className="mt-5 grid gap-4 text-slate-300 sm:grid-cols-3">
          <li>
            <strong className="block text-amber-300">01 · Create</strong>
            Organizers publish an event, categories, nominees, prices, and
            voting dates.
          </li>
          <li>
            <strong className="block text-amber-300">02 · Vote</strong>
            Supporters choose a nominee and pay securely with MoMo or card.
          </li>
          <li>
            <strong className="block text-amber-300">03 · Settle</strong>
            Verified votes are recorded and revenue is split automatically.
          </li>
        </ol>
      </section>
    </div>
  );
}
