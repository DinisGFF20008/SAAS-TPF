"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import type { UserRole } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/types";
import {
  IconDashboard,
  IconTicket,
  IconPlusCircle,
  IconFactory,
  IconBoxes,
  IconUsers,
  IconTruck,
  IconUpload,
  IconFileText,
  IconHistory,
  IconSettings,
  IconLogout,
} from "@/components/icons";

const NAV_ITEMS: { href: string; label: string; icon: typeof IconDashboard; roles?: UserRole[] }[] = [
  { href: "/dashboard", label: "Tableau de bord", icon: IconDashboard },
  { href: "/tickets", label: "Bons de pesee", icon: IconTicket },
  { href: "/tickets/new", label: "Ajouter un bon", icon: IconPlusCircle, roles: ["admin", "responsable_site", "operateur_bascule"] },
  { href: "/production", label: "Production", icon: IconFactory },
  { href: "/stocks", label: "Stocks", icon: IconBoxes },
  { href: "/clients", label: "Clients", icon: IconUsers },
  { href: "/trucks", label: "Camions TPF", icon: IconTruck },
  { href: "/import", label: "Import pesees", icon: IconUpload, roles: ["admin", "responsable_site", "operateur_bascule"] },
  { href: "/reports", label: "Rapports", icon: IconFileText },
  { href: "/historique", label: "Historique", icon: IconHistory },
  { href: "/settings", label: "Parametres", icon: IconSettings, roles: ["admin", "responsable_site"] },
];

export function Sidebar({
  role,
  fullName,
}: {
  role: UserRole;
  fullName: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const items = NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role));

  return (
    <>
      <div className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800 lg:hidden">
        <Logo height={32} />
        <div className="flex items-center gap-2">
          <ThemeToggle className="rounded-md border border-gray-300 p-2 text-gray-600 dark:border-slate-600 dark:text-slate-300" />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="rounded-md border border-gray-300 p-2 text-gray-600 dark:border-slate-600 dark:text-slate-300"
            aria-label="Ouvrir le menu"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <aside
        className={clsx(
          "z-20 flex w-64 shrink-0 flex-col border-r border-gray-200 bg-white transition-all dark:border-slate-700 dark:bg-slate-800",
          "lg:sticky lg:top-0 lg:h-screen",
          open ? "block" : "hidden lg:flex",
        )}
      >
        <div className="hidden border-b border-gray-100 px-5 py-5 dark:border-slate-700 lg:block">
          <Logo height={44} />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {items.map((item) => {
            const active =
              pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href) && item.href !== "/tickets/new");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={clsx(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition",
                  active
                    ? "bg-tpf-blue text-white"
                    : "text-gray-600 hover:bg-tpf-gray-light hover:text-tpf-blue dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white",
                )}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-gray-100 px-4 py-4 dark:border-slate-700">
          <div className="mb-3 hidden lg:block">
            <ThemeToggle className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-600 transition hover:bg-gray-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700" />
          </div>
          <p className="truncate text-sm font-semibold text-gray-800 dark:text-slate-200">{fullName}</p>
          <p className="text-xs text-gray-500 dark:text-slate-400">{ROLE_LABELS[role]}</p>
          <form action="/auth/sign-out" method="post">
            <button
              type="submit"
              className="mt-2 flex items-center gap-1.5 text-xs font-medium text-tpf-blue hover:underline"
            >
              <IconLogout className="h-3.5 w-3.5" />
              Se deconnecter
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
