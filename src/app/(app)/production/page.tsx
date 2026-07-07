import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  productionInPeriod,
  groupProductionByMachine,
  formatTons,
} from "@/lib/calculations";
import type { ProductionLog } from "@/lib/types";
import { KpiCard } from "@/components/kpi-card";
import { ProductionForm } from "./production-form";
import { createProductionLogAction } from "./actions";

export const dynamic = "force-dynamic";

const OBSERVATION_BADGES: Record<string, string> = {
  Normal: "bg-tpf-green-light text-tpf-green",
  Panne: "bg-red-50 text-red-600",
  Arret: "bg-amber-50 text-amber-700",
  Bourrage: "bg-orange-50 text-orange-700",
  Entretien: "bg-blue-50 text-blue-700",
  Manque_matiere: "bg-gray-100 text-gray-600",
};

export default async function ProductionPage() {
  const supabase = createSupabaseServerClient();

  const [{ data: products }, { data: logs }] = await Promise.all([
    supabase.from("products").select("id, name").eq("is_active", true).order("name"),
    supabase
      .from("production_logs")
      .select("*, products(id, name, unit)")
      .order("production_date", { ascending: false })
      .order("start_time", { ascending: false })
      .limit(300),
  ]);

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
        <h1 className="text-2xl font-bold text-gray-900">Production</h1>
        <p className="text-sm text-gray-500">
          Production journaliere declaree par les operateurs (concasseur, cribleur, autre).
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Aujourd'hui" value={formatTons(sumTon(day))} />
        <KpiCard label="Cette semaine" value={formatTons(sumTon(week))} />
        <KpiCard label="Ce mois" value={formatTons(sumTon(month))} />
        <KpiCard label="Cette annee" value={formatTons(sumTon(year))} />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {machineStats.map((m) => (
          <div key={m.machine} className="card p-4">
            <p className="text-xs font-semibold uppercase text-gray-500">{m.machine}</p>
            <p className="mt-1 text-xl font-bold text-tpf-blue">
              {m.yieldPerHour.toFixed(1)} kg/h
            </p>
            <p className="text-xs text-gray-500">
              {formatTons(m.tonnageKg)} produites - {m.hours.toFixed(1)} h - {m.incidents} incident(s)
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
              <th>Produit</th>
              <th>Tonnage (kg)</th>
              <th>Operateur</th>
              <th>Observation</th>
            </tr>
          </thead>
          <tbody>
            {list.map((l) => (
              <tr key={l.id}>
                <td>{l.production_date}</td>
                <td>{l.machine}</td>
                <td>{l.start_time?.slice(0, 5)}</td>
                <td>{l.end_time?.slice(0, 5)}</td>
                <td>{l.hours_worked?.toFixed(2)}</td>
                <td>{l.products?.name ?? "-"}</td>
                <td className="font-semibold">{l.tonnage_declared_kg.toLocaleString("fr-FR")}</td>
                <td>{l.operator ?? "-"}</td>
                <td>
                  <span className={`badge ${OBSERVATION_BADGES[l.observation] ?? "bg-gray-100"}`}>
                    {l.observation.replace("_", " ")}
                  </span>
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={9} className="py-8 text-center text-gray-400">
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
