"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { Logo } from "@/components/logo";
import type { UserRole } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/types";

const NAV_ITEMS: { href: string; label: string; roles?: UserRole[] }[] = [
  { href: "/dashboard", label: "Tableau de bord" },
  { href: "/tickets", label: "Bons de pesee" },
  { href: "/tickets/new", label: "Ajouter un bon", roles: ["admin", "responsable_site", "operateur_bascule"] },
  { href: "/production", label: "Production" },
  { href: "/stocks", label: "Stocks" },
  { href: "/clients", label: "Clients" },
  { href: "/trucks", label: "Camions TPF" },
  { href: "/reports", label: "Rapports" },
  { href: "/settings", label: "Parametres", roles: ["admin", "responsable_site"] },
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
      <div className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 lg:hidden">
        <Logo height={32} />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="rounded-md border border-gray-300 p-2 text-gray-600"
          aria-label="Ouvrir le menu"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <aside
        className={clsx(
          "z-20 flex w-64 shrink-0 flex-col border-r border-gray-200 bg-white transition-all",
          "lg:sticky lg:top-0 lg:h-screen",
          open ? "block" : "hidden lg:flex",
        )}
      >
        <div className="hidden border-b border-gray-100 px-5 py-5 lg:block">
          <Logo height={44} />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {items.map((item) => {
            const active =
              pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href) && item.href !== "/tickets/new");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={clsx(
                  "block rounded-lg px-3 py-2 text-sm font-medium transition",
                  active
                    ? "bg-tpf-blue text-white"
                    : "text-gray-600 hover:bg-tpf-gray-light hover:text-tpf-blue",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-gray-100 px-4 py-4">
          <p className="truncate text-sm font-semibold text-gray-800">{fullName}</p>
          <p className="text-xs text-gray-500">{ROLE_LABELS[role]}</p>
          <form action="/auth/sign-out" method="post">
            <button
              type="submit"
              className="mt-2 text-xs font-medium text-tpf-blue hover:underline"
            >
              Se deconnecter
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
