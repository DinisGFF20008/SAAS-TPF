import { format, subMonths } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  groupTicketsByMonth,
  groupProductionByMonth,
  groupTicketsByYear,
  groupProductionByYear,
  kgToTons,
} from "@/lib/calculations";
import type { ProductionLog, WeighbridgeTicket } from "@/lib/types";
import { MonthlyComparisonChart } from "@/components/charts";

export const dynamic = "force-dynamic";

export default async function HistoriquePage() {
  const supabase = createSupabaseServerClient();
  const historyStart = format(subMonths(new Date(), 25), "yyyy-MM-dd");

  const [{ data: tickets }, { data: productionLogs }] = await Promise.all([
    supabase
      .from("weighbridge_tickets")
      .select("*, clients(id, name), products(id, name, unit)")
      .gte("ticket_date", historyStart),
    supabase.from("production_logs").select("*, products(id, name, unit)").gte("production_date", historyStart),
  ]);

  const allTickets = (tickets ?? []) as unknown as WeighbridgeTicket[];
  const allProduction = (productionLogs ?? []) as unknown as ProductionLog[];

  const salesByMonth = groupTicketsByMonth(allTickets.filter((t) => t.operation === "Sortie"), 12);
  const entriesByMonth = groupTicketsByMonth(allTickets.filter((t) => ["Entree", "Decharge"].includes(t.operation)), 12);
  const productionByMonth = groupProductionByMonth(allProduction, 12);

  const salesByYear = groupTicketsByYear(allTickets.filter((t) => t.operation === "Sortie"));
  const entriesByYear = groupTicketsByYear(allTickets.filter((t) => ["Entree", "Decharge"].includes(t.operation)));
  const productionByYear = groupProductionByYear(allProduction);

  const yearComparisonData = salesByYear.map((y) => ({
    label: y.year,
    ventes: Number(kgToTons(y.tonnageKg).toFixed(1)),
    entrees: Number(kgToTons(entriesByYear.find((e) => e.year === y.year)?.tonnageKg ?? 0).toFixed(1)),
    production: Number(kgToTons(productionByYear.find((p) => p.year === y.year)?.tonnageKg ?? 0).toFixed(1)),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Historique</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400">
          Comparaisons mensuelles et annuelles de la production, des ventes et des entrees.
        </p>
      </div>

      <div className="card p-4">
        <h2 className="mb-3 text-sm font-semibold text-gray-700 dark:text-slate-300">Production par mois (12 derniers mois)</h2>
        <MonthlyComparisonChart
          data={productionByMonth.map((m) => ({ label: m.label, tonnage: Number(kgToTons(m.tonnageKg).toFixed(1)) }))}
          bars={[{ dataKey: "tonnage", name: "Production (t)", color: "#8C939B" }]}
        />
      </div>

      <div className="card p-4">
        <h2 className="mb-3 text-sm font-semibold text-gray-700 dark:text-slate-300">Ventes par mois (12 derniers mois)</h2>
        <MonthlyComparisonChart
          data={salesByMonth.map((m) => ({ label: m.label, tonnage: Number(kgToTons(m.tonnageKg).toFixed(1)) }))}
          bars={[{ dataKey: "tonnage", name: "Ventes (t)", color: "#1E8A5B" }]}
        />
      </div>

      <div className="card p-4">
        <h2 className="mb-3 text-sm font-semibold text-gray-700 dark:text-slate-300">Entrees par mois (12 derniers mois)</h2>
        <MonthlyComparisonChart
          data={entriesByMonth.map((m) => ({ label: m.label, tonnage: Number(kgToTons(m.tonnageKg).toFixed(1)) }))}
          bars={[{ dataKey: "tonnage", name: "Entrees (t)", color: "#0B3D63" }]}
        />
      </div>

      <div className="card p-4">
        <h2 className="mb-3 text-sm font-semibold text-gray-700 dark:text-slate-300">Comparaison entre annees</h2>
        {yearComparisonData.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-400 dark:text-slate-500">Pas encore assez de donnees pour comparer plusieurs annees.</p>
        ) : (
          <MonthlyComparisonChart
            data={yearComparisonData}
            bars={[
              { dataKey: "entrees", name: "Entrees (t)", color: "#0B3D63" },
              { dataKey: "ventes", name: "Ventes (t)", color: "#1E8A5B" },
              { dataKey: "production", name: "Production (t)", color: "#8C939B" },
            ]}
          />
        )}
      </div>
    </div>
  );
}
