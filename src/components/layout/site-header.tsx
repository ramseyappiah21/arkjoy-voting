import Link from "next/link";
import { Vote } from "lucide-react";
import { getCurrentEventSession } from "@/lib/auth";
import { LogoutButton } from "@/components/layout/logout-button";
import { MainNav } from "@/components/layout/main-nav";

export async function SiteHeader() {
  const eventSession = await getCurrentEventSession();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b1220]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-[#0b1220]">
              <Vote className="h-5 w-5" />
            </span>
            <span>
              ArkJoy <span className="text-amber-300">Vote</span>
            </span>
          </Link>
        </div>
        <div className="flex items-center gap-3 text-sm text-slate-200">
          {eventSession ? (
            <>
              <Link
                href="/dashboard"
                className="rounded-full bg-white/10 px-3 py-1.5 hover:bg-white/15"
              >
                My event
              </Link>
              <LogoutButton />
            </>
          ) : null}
        </div>
      </div>
      <div className="border-t border-white/5">
        <MainNav />
      </div>
    </header>
  );
}
