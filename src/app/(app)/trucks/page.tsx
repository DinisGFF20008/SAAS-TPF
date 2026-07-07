import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Truck } from "@/lib/types";
import { TruckForm } from "./truck-form";
import { createTruckAction, toggleTruckActiveAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function TrucksPage() {
  const supabase = createSupabaseServerClient();
  const { data: trucks } = await supabase.from("trucks").select("*").order("plate");
  const list = (trucks ?? []) as Truck[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Camions TPF</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400">Flotte de camions internes et camions exterieurs suivis.</p>
      </div>

      <TruckForm action={createTruckAction} />

      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>Immatriculation</th>
              <th>Type</th>
              <th>Transporteur</th>
              <th>Chauffeur</th>
              <th>Capacite (kg)</th>
              <th>Statut</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {list.map((t) => (
              <tr key={t.id}>
                <td className="font-medium">{t.plate}</td>
                <td>
                  <span className={`badge ${t.type === "TPF" ? "bg-tpf-blue/10 text-tpf-blue" : "bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-400"}`}>
                    {t.type}
                  </span>
                </td>
                <td>{t.carrier_name ?? "-"}</td>
                <td>{t.driver_name ?? "-"}</td>
                <td>{t.capacity_kg?.toLocaleString("fr-FR") ?? "-"}</td>
                <td>
                  <span className={`badge ${t.is_active ? "bg-tpf-green-light text-tpf-green" : "bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-400"}`}>
                    {t.is_active ? "Actif" : "Inactif"}
                  </span>
                </td>
                <td>
                  <form action={toggleTruckActiveAction}>
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="is_active" value={String(t.is_active)} />
                    <button type="submit" className="text-xs font-medium text-tpf-blue hover:underline">
                      {t.is_active ? "Desactiver" : "Activer"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-gray-400 dark:text-slate-500">Aucun camion enregistre.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
