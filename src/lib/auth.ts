import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export async function getCurrentUserAndProfile() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    console.error("[Auth] Erreur lors de la recuperation de l'utilisateur:", userError.message);
  }

  if (!user) {
    return { user: null, profile: null };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<Profile>();

  if (profileError) {
    console.error(
      "[Auth][RLS] Impossible de charger le profil de l'utilisateur",
      user.id,
      "- verifiez que la table 'profiles' existe et que les politiques RLS " +
        "autorisent la lecture pour l'utilisateur authentifie. Detail:",
      profileError.message,
    );
  } else if (!profile) {
    console.error(
      "[Auth] Aucun profil trouve pour l'utilisateur",
      user.id,
      "- le trigger 'on_auth_user_created' n'a peut-etre pas ete cree (voir supabase/schema.sql).",
    );
  }

  return { user, profile };
}

export function canWrite(role: string | undefined | null) {
  return role === "admin" || role === "responsable_site" || role === "operateur_bascule";
}

export function isAdmin(role: string | undefined | null) {
  return role === "admin" || role === "responsable_site";
}
