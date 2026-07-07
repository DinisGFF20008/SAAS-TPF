import { IconAlertTriangle } from "@/components/icons";

export interface NamedQueryError {
  label: string;
  message: string;
}

/**
 * Signale les erreurs de requetes Supabase (table manquante, politique RLS
 * bloquante, etc.) au lieu de les faire disparaitre silencieusement derriere
 * un tableau vide. Chaque erreur est aussi loguee cote serveur par l'appelant.
 */
export function DataErrorBanner({ errors }: { errors: NamedQueryError[] }) {
  if (errors.length === 0) return null;

  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
      <div className="flex items-start gap-3">
        <IconAlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="space-y-1">
          <p className="font-semibold">
            {errors.length === 1
              ? "Certaines donnees n'ont pas pu etre chargees."
              : "Plusieurs donnees n'ont pas pu etre chargees."}
          </p>
          <ul className="list-inside list-disc space-y-0.5">
            {errors.map((e) => (
              <li key={e.label}>
                <span className="font-medium">{e.label}</span> : {e.message}
              </li>
            ))}
          </ul>
          <p className="text-xs opacity-80">
            Causes frequentes : table absente (executez supabase/schema.sql), ou
            politique RLS ne autorisant pas la lecture pour ce role. Detail
            technique disponible dans les logs serveur.
          </p>
        </div>
      </div>
    </div>
  );
}

/** A appeler cote serveur pour chaque requete Supabase critique d'une page. */
export function logQueryError(context: string, error: { message: string } | null | undefined) {
  if (!error) return null;
  console.error(`[Supabase][${context}]`, error.message);
  return { label: context, message: error.message } satisfies NamedQueryError;
}
