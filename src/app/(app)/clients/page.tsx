import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Client } from "@/lib/types";
import { ClientForm } from "./client-form";
import { createClientAction, toggleClientActiveAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const supabase = createSupabaseServerClient();
  const { data: clients } = await supabase.from("clients").select("*").order("name");
  const list = (clients ?? []) as Client[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Clients</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400">Gestion des clients exterieurs de la plateforme de recyclage.</p>
      </div>

      <ClientForm action={createClientAction} />

      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Contact</th>
              <th>Telephone</th>
              <th>Email</th>
              <th>Statut</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id}>
                <td className="font-medium">{c.name}</td>
                <td>{c.contact_name ?? "-"}</td>
                <td>{c.phone ?? "-"}</td>
                <td>{c.email ?? "-"}</td>
                <td>
                  <span className={`badge ${c.is_active ? "bg-tpf-green-light text-tpf-green" : "bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-400"}`}>
                    {c.is_active ? "Actif" : "Inactif"}
                  </span>
                </td>
                <td>
                  <form action={toggleClientActiveAction}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="is_active" value={String(c.is_active)} />
                    <button type="submit" className="text-xs font-medium text-tpf-blue hover:underline">
                      {c.is_active ? "Desactiver" : "Activer"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-400 dark:text-slate-500">Aucun client enregistre.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
