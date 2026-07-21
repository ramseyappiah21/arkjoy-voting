import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-[#070b14] text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} ArkJoy Vote. Secure paid voting for
          Ghana.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link href="/about" className="hover:text-white">
            About
          </Link>
          <Link href="/contact" className="hover:text-white">
            Contact us
          </Link>
          <Link href="/dashboard/login" className="hover:text-white">
            Organizer login
          </Link>
          <Link href="/results" className="hover:text-white">
            Live results
          </Link>
          <Link href="/terms" className="hover:text-white">
            Terms
          </Link>
          <Link href="/privacy" className="hover:text-white">
            Privacy
          </Link>
        </div>
      </div>
    </footer>
  );
}
