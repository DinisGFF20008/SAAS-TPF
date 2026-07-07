import Link from "next/link";

export default function AppNotFound() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      <h1 className="text-xl font-bold text-gray-900 dark:text-slate-100">Element introuvable</h1>
      <p className="max-w-md text-sm text-gray-600 dark:text-slate-400">
        L&apos;element demande (bon, camion, produit...) n&apos;existe pas ou a ete
        supprime entre-temps.
      </p>
      <Link href="/dashboard" className="btn-primary">
        Retour au tableau de bord
      </Link>
    </div>
  );
}
