import { checkSupabaseEnv } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default function ConfigErrorPage() {
  const env = checkSupabaseEnv();
  const hasUrl = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const hasAnonKey = Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  return (
    <div className="flex min-h-screen items-center justify-center bg-tpf-blue px-4">
      <div className="w-full max-w-2xl space-y-6 rounded-2xl bg-white p-8 shadow-xl dark:bg-slate-800">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-slate-100">
            Configuration Supabase manquante ou invalide
          </h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-slate-400">
            L&apos;application ne peut pas se connecter a Supabase. C&apos;est la cause la
            plus frequente d&apos;un ecran d&apos;erreur generique au demarrage. Corrigez les
            points ci-dessous puis rechargez la page.
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 dark:border-slate-700">
          <table className="w-full text-sm">
            <tbody>
              <tr className="border-b border-gray-100 dark:border-slate-700">
                <td className="px-4 py-3 font-medium text-gray-700 dark:text-slate-300">
                  NEXT_PUBLIC_SUPABASE_URL
                </td>
                <td className="px-4 py-3">
                  <StatusBadge ok={hasUrl && env !== null} />
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-gray-700 dark:text-slate-300">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </td>
                <td className="px-4 py-3">
                  <StatusBadge ok={hasAnonKey} />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="space-y-2 text-sm text-gray-600 dark:text-slate-400">
          <p className="font-semibold text-gray-800 dark:text-slate-200">A verifier :</p>
          <ul className="list-inside list-disc space-y-1">
            <li>
              En local : le fichier <code className="rounded bg-gray-100 px-1 dark:bg-slate-700">.env.local</code>{" "}
              existe et contient les deux variables (voir{" "}
              <code className="rounded bg-gray-100 px-1 dark:bg-slate-700">.env.example</code>), puis redemarrez{" "}
              <code className="rounded bg-gray-100 px-1 dark:bg-slate-700">npm run dev</code>.
            </li>
            <li>
              En production (Vercel ou autre) : les variables sont definies dans les
              parametres du projet, avec le prefixe exact{" "}
              <code className="rounded bg-gray-100 px-1 dark:bg-slate-700">NEXT_PUBLIC_</code>, sans espace ni
              guillemet superflu, puis un nouveau deploiement a ete declenche.
            </li>
            <li>
              La valeur de <code className="rounded bg-gray-100 px-1 dark:bg-slate-700">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
              est bien une URL complete (ex. <code className="rounded bg-gray-100 px-1 dark:bg-slate-700">https://xxxx.supabase.co</code>),
              recuperee depuis Project Settings &gt; API dans Supabase.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ ok }: { ok: boolean }) {
  return (
    <span
      className={`badge ${
        ok
          ? "bg-tpf-green-light text-tpf-green"
          : "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-300"
      }`}
    >
      {ok ? "OK" : "Manquant ou invalide"}
    </span>
  );
}
