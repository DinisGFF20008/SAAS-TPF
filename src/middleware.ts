import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { checkSupabaseEnv } from "@/lib/supabase/env";

const PUBLIC_PATHS = ["/login", "/auth", "/config-error"];

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request: { headers: request.headers } });

  const isPublicPath = PUBLIC_PATHS.some((path) =>
    request.nextUrl.pathname.startsWith(path),
  );

  // Si la configuration Supabase est absente/invalide, on ne doit JAMAIS planter
  // le middleware (il s'execute sur chaque requete). On redirige plutot vers une
  // page de diagnostic claire, sauf pour les routes publiques et la page de
  // diagnostic elle-meme.
  const env = checkSupabaseEnv();
  if (!env) {
    console.error(
      "[Middleware] Configuration Supabase manquante ou invalide - verifiez " +
        "NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
    if (request.nextUrl.pathname.startsWith("/config-error")) {
      return response;
    }
    return NextResponse.redirect(new URL("/config-error", request.url));
  }

  try {
    const supabase = createServerClient(env.url, env.anonKey, {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          response = NextResponse.next({ request: { headers: request.headers } });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          response = NextResponse.next({ request: { headers: request.headers } });
          response.cookies.set({ name, value: "", ...options });
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user && !isPublicPath) {
      const redirectUrl = new URL("/login", request.url);
      redirectUrl.searchParams.set("redirectTo", request.nextUrl.pathname);
      return NextResponse.redirect(redirectUrl);
    }

    if (user && request.nextUrl.pathname === "/login") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return response;
  } catch (error) {
    // Ne jamais laisser une erreur reseau/auth planter toute l'application :
    // on logue le detail et on laisse passer la requete. Les pages protegees
    // redirigeront elles-memes vers /login si l'utilisateur n'est pas authentifie
    // (getCurrentUserAndProfile), et afficheront une erreur claire si un vrai
    // probleme de configuration subsiste.
    console.error("[Middleware] Erreur inattendue lors de la verification d'authentification:", error);
    return response;
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|logo-tpf.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
