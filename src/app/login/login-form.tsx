"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Logo } from "@/components/logo";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        console.error("[Auth] Echec de connexion:", signInError.message);
        setError("Email ou mot de passe incorrect.");
        return;
      }

      const redirectTo = searchParams.get("redirectTo") ?? "/dashboard";
      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      if (err instanceof Error && err.name === "SupabaseConfigError") {
        console.error("[Auth][Config]", err.message);
        router.push("/config-error");
        return;
      }
      console.error("[Auth] Erreur inattendue lors de la connexion:", err);
      setError("Connexion impossible pour le moment. Reessayez dans quelques instants.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
      <div className="mb-8 flex justify-center">
        <Logo height={56} />
      </div>
      <h1 className="mb-1 text-center text-xl font-bold text-gray-900 dark:text-slate-100">
        TPF Recyclage
      </h1>
      <p className="mb-6 text-center text-sm text-gray-500 dark:text-slate-400">
        Connectez-vous pour acceder a la plateforme de gestion.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="label">
            Adresse email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="prenom.nom@tpf.fr"
          />
        </div>

        <div>
          <label htmlFor="password" className="label">
            Mot de passe
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="********"
          />
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Connexion..." : "Se connecter"}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-gray-400 dark:text-slate-500">
        Acces reserve au personnel TPF Recyclage.
      </p>
    </div>
  );
}
