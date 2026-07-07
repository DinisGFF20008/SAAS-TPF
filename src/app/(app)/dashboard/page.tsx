import { startOfYear, subDays, format, eachDayOfInterval } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { KpiCard } from "@/components/kpi-card";
import {
  ticketsInPeriod,
  productionInPeriod,
  splitByTruckType,
  groupProductionByMachine,
  groupTonnageByClient,
  groupTonnageByProduct,
  sumNetWeightKg,
  formatTons,
  kgToTons,
} from "@/lib/calculations";
import type { ProductionLog, StockLevel, Truck, WeighbridgeTicket } from "@/lib/types";
import { DailyTonnageChart, TruckTypePieChart, TopProductsChart } from "./charts";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = createSupabaseServerClient();
  const yearStart = format(startOfYear(new Date()), "yyyy-MM-dd");

  const [
    { data: tickets },
    { data: productionLogs },
    { data: stockLevels },
    { data: trucks },
  ] = await Promise.all([
    supabase
      .from("weighbridge_tickets")
      .select("*, clients(id, name), products(id, name, unit)")
      .gte("ticket_date", yearStart)
      .order("ticket_date", { ascending: false }),
    supabase
      .from("production_logs")
      .select("*, products(id, name, unit)")
      .gte("production_date", yearStart),
    supabase.from("stock_levels").select("*, products(id, name, unit)"),
    supabase.from("trucks").select("*").eq("is_active", true),
  ]);

  const allTickets = (tickets ?? []) as unknown as WeighbridgeTicket[];
  const allProduction = (productionLogs ?? []) as unknown as ProductionLog[];
  const stocks = (stockLevels ?? []) as unknown as StockLevel[];
  const activeTrucks = (trucks ?? []) as Truck[];

  const entryOps = ["Entree", "Decharge"];
  const entries = allTickets.filter((t) => entryOps.includes(t.operation));
  const exits = allTickets.filter((t) => t.operation === "Sortie");

  const periods = ["day", "week", "month", "year"] as const;
  const entriesByPeriod = Object.fromEntries(
    periods.map((p) => [p, sumNetWeightKg(ticketsInPeriod(entries, p))]),
  );
  const exitsByPeriod = Object.fromEntries(
    periods.map((p) => [p, sumNetWeightKg(ticketsInPeriod(exits, p))]),
  );
  const productionByPeriod = Object.fromEntries(
    periods.map((p) => [
      p,
      productionInPeriod(allProduction, p).reduce((acc, l) => acc + (l.tonnage_declared_kg ?? 0), 0),
    ]),
  );

  const split = splitByTruckType(allTickets);
  const machineStats = groupProductionByMachine(allProduction);
  const concasseur = machineStats.find((m) => m.machine === "Concasseur");
  const cribleur = machineStats.find((m) => m.machine === "Cribleur");

  const topClients = groupTonnageByClient(allTickets).slice(0, 5);
  const topProducts = groupTonnageByProduct(allTickets).slice(0, 5);

  const last14Days = eachDayOfInterval({ start: subDays(new Date(), 13), end: new Date() });
  const dailyChartData = last14Days.map((day) => {
    const dayStr = format(day, "yyyy-MM-dd");
    const dayTickets = allTickets.filter((t) => t.ticket_date === dayStr);
    return {
      date: format(day, "dd/MM"),
      tonnesTpf: Number(kgToTons(sumNetWeightKg(dayTickets.filter((t) => t.truck_type === "TPF"))).toFixed(2)),
      tonnesExterieur: Number(kgToTons(sumNetWeightKg(dayTickets.filter((t) => t.truck_type === "Exterieur"))).toFixed(2)),
    };
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
        <p className="text-sm text-gray-500">Vue d&apos;ensemble de l&apos;activite du site TPF Recyclage.</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Tonnes entrees</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard label="Aujourd'hui" value={formatTons(entriesByPeriod.day)} accent="blue" />
          <KpiCard label="Semaine" value={formatTons(entriesByPeriod.week)} accent="blue" />
          <KpiCard label="Mois" value={formatTons(entriesByPeriod.month)} accent="blue" />
          <KpiCard label="Annee" value={formatTons(entriesByPeriod.year)} accent="blue" />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Tonnes sorties</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard label="Aujourd'hui" value={formatTons(exitsByPeriod.day)} accent="green" />
          <KpiCard label="Semaine" value={formatTons(exitsByPeriod.week)} accent="green" />
          <KpiCard label="Mois" value={formatTons(exitsByPeriod.month)} accent="green" />
          <KpiCard label="Annee" value={formatTons(exitsByPeriod.year)} accent="green" />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Production declaree</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard label="Aujourd'hui" value={formatTons(productionByPeriod.day)} accent="gray" />
          <KpiCard label="Semaine" value={formatTons(productionByPeriod.week)} accent="gray" />
          <KpiCard label="Mois" value={formatTons(productionByPeriod.month)} accent="gray" />
          <KpiCard label="Annee" value={formatTons(productionByPeriod.year)} accent="gray" />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <KpiCard label="Camions actifs" value={String(activeTrucks.length)} sublabel="Flotte TPF + exterieurs suivis" />
        <KpiCard label="Passages TPF" value={String(split.tpf.passages)} sublabel={formatTons(split.tpf.tonnageKg)} />
        <KpiCard label="Passages exterieurs" value={String(split.exterieur.passages)} sublabel={formatTons(split.exterieur.tonnageKg)} />
        <KpiCard
          label="Rendement concasseur / cribleur"
          value={`${(concasseur?.yieldPerHour ?? 0).toFixed(0)} / ${(cribleur?.yieldPerHour ?? 0).toFixed(0)} kg/h`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-gray-700">Tonnage journalier (14 derniers jours)</h3>
          <DailyTonnageChart data={dailyChartData} />
        </div>
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-gray-700">Repartition TPF / exterieur (annee)</h3>
          <TruckTypePieChart tpfTon={kgToTons(split.tpf.tonnageKg)} exterieurTon={kgToTons(split.exterieur.tonnageKg)} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-gray-700">Produits les plus vendus (annee)</h3>
          <TopProductsChart data={topProducts.map((p) => ({ name: p.name, tonnage: Number(kgToTons(p.tonnageKg).toFixed(2)) }))} />
        </div>
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-gray-700">Meilleurs clients (annee)</h3>
          <ul className="divide-y divide-gray-100">
            {topClients.map((c) => (
              <li key={c.name} className="flex items-center justify-between py-2 text-sm">
                <span className="font-medium text-gray-700">{c.name}</span>
                <span className="text-gray-500">{formatTons(c.tonnageKg)} - {c.passages} passages</span>
              </li>
            ))}
            {topClients.length === 0 && <li className="py-4 text-center text-gray-400">Aucune donnee.</li>}
          </ul>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <h3 className="border-b border-gray-100 p-4 text-sm font-semibold text-gray-700">Stock theorique par produit</h3>
        <table className="table-base">
          <thead>
            <tr>
              <th>Produit</th>
              <th>Stock initial</th>
              <th>Stock actuel theorique</th>
            </tr>
          </thead>
          <tbody>
            {stocks.map((s) => (
              <tr key={s.id}>
                <td>{s.products?.name ?? "-"}</td>
                <td>{formatTons(s.initial_stock_kg)}</td>
                <td className="font-semibold">{formatTons(s.current_stock_kg)}</td>
              </tr>
            ))}
            {stocks.length === 0 && (
              <tr>
                <td colSpan={3} className="py-6 text-center text-gray-400">Aucun stock initialise.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
