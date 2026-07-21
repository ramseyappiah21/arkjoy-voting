import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <h1 className="text-3xl font-bold text-white">Page not found</h1>
      <p className="mt-3 text-slate-400">
        This page is not part of the admin console.
      </p>
      <Link
        href="/admin"
        className="mt-8 rounded-xl bg-amber-400 px-5 py-2.5 font-semibold text-[#0b1220]"
      >
        Back to admin
      </Link>
    </div>
  );
}
