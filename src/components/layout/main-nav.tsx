"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Building2,
  FilePenLine,
  Home,
  Info,
  Mail,
} from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/", label: "Home", icon: Home },
  { href: "/results", label: "Live Results", icon: BarChart3 },
  { href: "/nominations", label: "Nomination Filling", icon: FilePenLine },
  { href: "/contact", label: "Contact Us", icon: Mail },
  { href: "/about", label: "About", icon: Info },
  { href: "/dashboard/login", label: "Organizer Dashboard", icon: Building2 },
];

export function MainNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main navigation"
      className="mx-auto max-w-6xl overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <div className="flex min-w-max gap-1 py-2">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/"
              ? pathname === "/"
              : href === "/dashboard/login"
                ? pathname.startsWith("/dashboard")
                : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition sm:text-sm",
                active
                  ? "bg-amber-400 text-[#0b1220] shadow-sm shadow-amber-400/20"
                  : "text-slate-300 hover:bg-white/10 hover:text-white",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
