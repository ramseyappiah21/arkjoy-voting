import Link from "next/link";
import { Shield } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { LogoutButton } from "@/components/layout/logout-button";

export const metadata = {
  title: {
    default: "Admin Console",
    template: "%s · ArkJoy Admin",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-full flex-1 flex-col bg-[#070b14]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b1220]/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link
            href={user?.role === "admin" ? "/admin" : "/admin/login"}
            className="flex items-center gap-2 text-sm font-semibold text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-700 text-amber-300">
              <Shield className="h-4 w-4" />
            </span>
            ArkJoy Admin Console
          </Link>
          <div className="flex items-center gap-3 text-sm">
            {user?.role === "admin" ? (
              <>
                <span className="hidden text-slate-400 sm:inline">
                  {user.email}
                </span>
                <LogoutButton redirectTo="/admin/login" />
              </>
            ) : null}
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-white/10 px-4 py-4 text-center text-xs text-slate-500">
        Staff only · Not part of the public voting site
      </footer>
    </div>
  );
}
