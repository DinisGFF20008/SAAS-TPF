import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = createSupabaseServerClient();
    await supabase.auth.signOut();
  } catch (error) {
    console.error("[Auth] Erreur lors de la deconnexion:", error);
  }
  return NextResponse.redirect(new URL("/login", request.url));
}
