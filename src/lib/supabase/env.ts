/**
 * Validation centralisee des variables d'environnement Supabase.
 *
 * Sans cette verification, un client Supabase construit avec une URL vide ou
 * invalide (`new URL(undefined)`) leve une exception opaque au tout premier
 * appel - y compris dans le middleware, qui s'execute sur chaque requete et
 * plante alors l'application entiere avec une page d'erreur generique.
 */
export class SupabaseConfigError extends Error {
  missing: string[];

  constructor(missing: string[]) {
    super(
      `Configuration Supabase manquante ou invalide (${missing.join(", ")}). ` +
        "Verifiez NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY " +
        "dans .env.local (developpement) ou les variables d'environnement du " +
        "projet de deploiement (production).",
    );
    this.name = "SupabaseConfigError";
    this.missing = missing;
  }
}

export interface SupabaseEnv {
  url: string;
  anonKey: string;
}

/** Renvoie la config Supabase ou lance une SupabaseConfigError explicite. */
export function getSupabaseEnv(): SupabaseEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const missing: string[] = [];

  if (!url) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!anonKey) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");

  if (missing.length === 0 && url) {
    try {
      // eslint-disable-next-line no-new
      new URL(url);
    } catch {
      missing.push("NEXT_PUBLIC_SUPABASE_URL (URL invalide)");
    }
  }

  if (missing.length > 0) {
    console.error("[Supabase][Config] Variables manquantes ou invalides:", missing);
    throw new SupabaseConfigError(missing);
  }

  return { url: url!, anonKey: anonKey! };
}

/** Version non bloquante : ne leve jamais, utile dans le middleware. */
export function checkSupabaseEnv(): SupabaseEnv | null {
  try {
    return getSupabaseEnv();
  } catch {
    return null;
  }
}
