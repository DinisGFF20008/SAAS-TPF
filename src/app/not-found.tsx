import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-tpf-blue px-4">
      <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-8 text-center shadow-xl dark:bg-slate-800">
        <h1 className="text-xl font-bold text-gray-900 dark:text-slate-100">Page introuvable</h1>
        <p className="text-sm text-gray-600 dark:text-slate-400">
          L&apos;adresse demandee n&apos;existe pas ou plus.
        </p>
        <Link href="/dashboard" className="btn-primary inline-flex">
          Retour au tableau de bord
        </Link>
      </div>
    </div>
  );
}
