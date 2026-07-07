import {
  productionInPeriod,
  groupProductionByMachine,
  formatTons,
} from "@/lib/calculations";
import type { ProductionLog } from "@/lib/types";
import { KpiCard } from "@/components/kpi-card";
import { getCurrentUserAndProfile, isAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ProductionForm } from "./production-form";
import { createProductionLogAction, deleteProductionLogAction } from "./actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { DataErrorBanner, logQueryError } from "@/components/data-error-banner";

export const dynamic = "force-dynamic";

const OBSERVATION_BADGES: Record<string, string> = {
  Normal: "bg-tpf-green-light text-tpf-green",
  Panne: "bg-red-50 text-red-600",
  Arret: "bg-amber-50 text-amber-700",
  Bourrage: "bg-orange-50 text-orange-700",
  Entretien: "bg-blue-50 text-blue-700",
  Manque_matiere: "bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-400",
};

function availabilityColor(pct: number) {
  if (pct >= 85) return "text-tpf-green";
  if (pct >= 60) return "text-amber-600";
  return "text-red-600";
}

export default async function ProductionPage() {
  const supabase = createSupabaseServerClient();
  const { profile } = await getCurrentUserAndProfile();
  const canDelete = isAdmin(profile?.role);

  const [
    { data: products, error: productsError },
    { data: logs, error: logsError },
  ] = await Promise.all([
    supabase.from("products").select("id, name").eq("is_active", true).order("name"),
    supabase
      .from("production_logs")
      .select("*, products(id, name, unit)")
      .order("production_date", { ascending: false })
      .order("start_time", { ascending: false })
      .limit(300),
  ]);

  const dataErrors = [
    logQueryError("Production", logsError),
    logQueryError("Produits", productsError),
  ].filter((e): e is NonNullable<typeof e> => e !== null);

  const list = (logs ?? []) as unknown as ProductionLog[];
  const day = productionInPeriod(list, "day");
  const week = productionInPeriod(list, "week");
  const month = productionInPeriod(list, "month");
  const year = productionInPeriod(list, "year");
  const machineStats = groupProductionByMachine(list);

  const sumTon = (arr: ProductionLog[]) =>
    arr.reduce((acc, l) => acc + (l.tonnage_declared_kg ?? 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Production</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400">
          Production journaliere declaree par les operateurs (concasseur, cribleur, autre).
        </p>
      </div>

      <DataErrorBanner errors={dataErrors} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Aujourd'hui" value={formatTons(sumTon(day))} />
        <KpiCard label="Cette semaine" value={formatTons(sumTon(week))} />
        <KpiCard label="Ce mois" value={formatTons(sumTon(month))} />
        <KpiCard label="Cette annee" value={formatTons(sumTon(year))} />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {machineStats.map((m) => (
          <div key={m.machine} className="card p-4">
            <p className="text-xs font-semibold uppercase text-gray-500 dark:text-slate-400">{m.machine}</p>
            <p className="mt-1 text-xl font-bold text-tpf-blue">
              {m.yieldPerHour.toFixed(1)} kg/h
            </p>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              {formatTons(m.tonnageKg)} produites - {m.hours.toFixed(1)} h - {m.incidents} incident(s)
            </p>
            <p className={`mt-1 text-xs font-semibold ${availabilityColor(m.availabilityPercent)}`}>
              Disponibilite {m.availabilityPercent.toFixed(0)}% - {m.stopsCount} arret(s) - {m.downtimeMinutes.toFixed(0)} min
            </p>
          </div>
        ))}
      </div>

      <ProductionForm products={products ?? []} action={createProductionLogAction} />

      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>Date</th>
              <th>Machine</th>
              <th>Debut</th>
              <th>Fin</th>
              <th>Heures</th>
              <th>Arrets</th>
              <th>Temps arret</th>
              <th>Disponibilite</th>
              <th>Produit</th>
              <th>Tonnage (kg)</th>
              <th>Operateur</th>
              <th>Observation</th>
              {canDelete && <th></th>}
            </tr>
          </thead>
          <tbody>
            {list.map((l) => {
              const availability = l.hours_worked > 0 ? Math.min(((l.hours_worked * 60 - (l.downtime_minutes ?? 0)) / (l.hours_worked * 60)) * 100, 100) : 0;
              return (
                <tr key={l.id}>
                  <td>{l.production_date}</td>
                  <td>{l.machine}</td>
                  <td>{l.start_time?.slice(0, 5)}</td>
                  <td>{l.end_time?.slice(0, 5)}</td>
                  <td>{l.hours_worked?.toFixed(2)}</td>
                  <td>{l.stops_count}</td>
                  <td title={l.downtime_cause ?? ""}>{l.downtime_minutes} min</td>
                  <td className={`font-semibold ${availabilityColor(availability)}`}>{availability.toFixed(0)}%</td>
                  <td>{l.products?.name ?? "-"}</td>
                  <td className="font-semibold">{l.tonnage_declared_kg.toLocaleString("fr-FR")}</td>
                  <td>{l.operator ?? "-"}</td>
                  <td>
                    <span className={`badge ${OBSERVATION_BADGES[l.observation] ?? "bg-gray-100 dark:bg-slate-700"}`}>
                      {l.observation.replace("_", " ")}
                    </span>
                  </td>
                  {canDelete && (
                    <td>
                      <form action={deleteProductionLogAction}>
                        <input type="hidden" name="id" value={l.id} />
                        <ConfirmSubmitButton
                          confirmMessage="Supprimer definitivement cette declaration de production ?"
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Supprimer
                        </ConfirmSubmitButton>
                      </form>
                    </td>
                  )}
                </tr>
              );
            })}
            {list.length === 0 && (
              <tr>
                <td colSpan={canDelete ? 13 : 12} className="py-8 text-center text-gray-400 dark:text-slate-500">
                  Aucune production declaree pour le moment.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
