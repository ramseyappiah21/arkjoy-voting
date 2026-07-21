import Link from "next/link";

export default function PublicNotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <p className="text-sm font-medium uppercase tracking-[0.2em] text-amber-300">
        404
      </p>
      <h1 className="mt-3 text-3xl font-bold text-white">Page not found</h1>
      <p className="mt-3 text-slate-400">
        That contest, category, or nominee link may be outdated. Head back home
        and open the event again.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-amber-400 px-5 py-2.5 font-semibold text-[#0b1220]"
        >
          Browse events
        </Link>
        <Link
          href="/results"
          className="rounded-xl border border-white/15 px-5 py-2.5 text-white hover:bg-white/10"
        >
          Live results
        </Link>
      </div>
    </div>
  );
}
