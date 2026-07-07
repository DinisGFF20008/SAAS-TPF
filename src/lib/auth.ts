import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export async function getCurrentUserAndProfile() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<Profile>();

  return { user, profile };
}

export function canWrite(role: string | undefined | null) {
  return role === "admin" || role === "responsable_site" || role === "operateur_bascule";
}

export function isAdmin(role: string | undefined | null) {
  return role === "admin" || role === "responsable_site";
}
