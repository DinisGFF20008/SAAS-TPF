"use client";

import Link from "next/link";
import { useEffect } from "react";

export function ErrorDisplay({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[TPF Recyclage] Erreur applicative:", error);
  }, [error]);

  const isConfigError =
    error.name === "SupabaseConfigError" || error.message?.includes("Configuration Supabase");

  return (
    <div className="flex min-h-screen items-center justify-center bg-tpf-blue px-4">
      <div className="w-full max-w-2xl space-y-5 rounded-2xl bg-white p-8 shadow-xl dark:bg-slate-800">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-slate-100">
            {isConfigError ? "Configuration Supabase manquante" : "Une erreur inattendue est survenue"}
          </h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-slate-400">
            {isConfigError
              ? "L'application ne peut pas se connecter a Supabase. Consultez la page de diagnostic pour corriger la configuration."
              : "Le detail technique ci-dessous peut aider a identifier la cause (table manquante, droits RLS insuffisants, erreur reseau...)."}
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-xs text-gray-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          <p className="font-mono break-words">{error.message || "Erreur sans message."}</p>
          {error.digest && (
            <p className="mt-2 font-mono text-gray-400 dark:text-slate-500">Reference : {error.digest}</p>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="btn-primary">
            Reessayer
          </button>
          {isConfigError && (
            <Link href="/config-error" className="btn-secondary">
              Voir le diagnostic
            </Link>
          )}
          <Link href="/dashboard" className="btn-secondary">
            Retour au tableau de bord
          </Link>
        </div>
      </div>
    </div>
  );
}
