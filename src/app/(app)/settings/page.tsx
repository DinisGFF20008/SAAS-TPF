import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUserAndProfile, isAdmin } from "@/lib/auth";
import type { Product, Profile } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/types";
import {
  updateUserRoleAction,
  createProductAction,
  toggleProductActiveAction,
  updateProductPriceAction,
} from "./actions";
import { RoleSelectForm, ProductForm, PriceInlineForm } from "./settings-forms";
import { Logo } from "@/components/logo";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { profile } = await getCurrentUserAndProfile();

  if (!profile || !isAdmin(profile.role)) {
    redirect("/dashboard");
  }

  const supabase = createSupabaseServerClient();
  const [{ data: profiles }, { data: products }] = await Promise.all([
    supabase.from("profiles").select("*").order("full_name"),
    supabase.from("products").select("*").order("name"),
  ]);

  const users = (profiles ?? []) as Profile[];
  const productList = (products ?? []) as Product[];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Parametres</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400">Gestion des utilisateurs, roles et produits (reserve aux administrateurs).</p>
      </div>

      <div className="card flex items-center gap-4 p-4">
        <Logo height={48} />
        <div>
          <p className="font-semibold text-gray-900 dark:text-slate-100">TPF Recyclage</p>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Ce logo est utilise sur la page de connexion, la barre laterale, le tableau de bord et les exports PDF/Excel.
            Remplacez <code className="rounded bg-gray-100 dark:bg-slate-700 px-1">public/logo-tpf.svg</code> par le fichier officiel pour le mettre a jour partout.
          </p>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <h2 className="border-b border-gray-100 dark:border-slate-700 p-4 text-lg font-semibold text-gray-900 dark:text-slate-100">Utilisateurs et roles</h2>
        <table className="table-base">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Role</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td className="font-medium">{u.full_name}</td>
                <td className="w-64">
                  <RoleSelectForm userId={u.id} currentRole={u.role} action={updateUserRoleAction} />
                </td>
                <td>{u.is_active ? "Actif" : "Inactif"}</td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={3} className="py-6 text-center text-gray-400 dark:text-slate-500">Aucun utilisateur.</td>
              </tr>
            )}
          </tbody>
        </table>
        <p className="border-t border-gray-100 dark:border-slate-700 p-4 text-xs text-gray-500 dark:text-slate-400">
          Les comptes sont crees depuis le tableau de bord Supabase (Authentication). Un profil est genere automatiquement
          au premier login ; attribuez ensuite le role adapte ici.
        </p>
      </div>

      <div className="card space-y-4 p-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">Produits</h2>
        <ProductForm action={createProductAction} />
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Unite</th>
                <th>Prix / tonne (EUR)</th>
                <th>Statut</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {productList.map((p) => (
                <tr key={p.id}>
                  <td className="font-medium">{p.name}</td>
                  <td>{p.unit}</td>
                  <td>
                    <PriceInlineForm productId={p.id} currentPrice={p.price_per_ton} action={updateProductPriceAction} />
                  </td>
                  <td>
                    <span className={`badge ${p.is_active ? "bg-tpf-green-light text-tpf-green" : "bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-400"}`}>
                      {p.is_active ? "Actif" : "Inactif"}
                    </span>
                  </td>
                  <td>
                    <form action={toggleProductActiveAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="is_active" value={String(p.is_active)} />
                      <button type="submit" className="text-xs font-medium text-tpf-blue hover:underline">
                        {p.is_active ? "Desactiver" : "Activer"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
              {productList.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-gray-400 dark:text-slate-500">Aucun produit.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card p-4 text-sm text-gray-600 dark:text-slate-400">
        <h2 className="mb-2 text-lg font-semibold text-gray-900 dark:text-slate-100">Roles disponibles</h2>
        <ul className="list-inside list-disc space-y-1">
          {Object.entries(ROLE_LABELS).map(([key, label]) => (
            <li key={key}><span className="font-medium">{label}</span></li>
          ))}
        </ul>
      </div>
    </div>
  );
}
