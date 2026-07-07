import Link from "next/link";
import { subMonths, format } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { KpiCard } from "@/components/kpi-card";
import { AlertsPanel } from "@/components/alerts-panel";
import {
  IconTruck,
  IconUsers,
  IconBoxes,
  IconFactory,
} from "@/components/icons";
import {
  getPeriodRange,
  getCustomRange,
  isDateInRange,
  splitByTruckType,
  groupProductionByMachine,
  groupTonnageByClient,
  groupTonnageByProduct,
  sumNetWeightKg,
  countUniqueTrucks,
  countUniqueClients,
  computeStockAlerts,
  computeProductionAlerts,
  computeStockHistory,
  formatTons,
  kgToTons,
  type Period,
} from "@/lib/calculations";
import type { Product, ProductionLog, StockLevel, WeighbridgeTicket } from "@/lib/types";
import { DailyTonnageChart, TruckTypePieChart, TopProductsChart, TrendLineChart } from "@/components/charts";
import { DailySummary } from "./daily-summary";
import { DataErrorBanner, logQueryError } from "@/components/data-error-banner";

export const dynamic = "force-dynamic";

const PRESETS: { key: Period | "custom"; label: string }[] = [
  { key: "day", label: "Aujourd'hui" },
  { key: "yesterday", label: "Hier" },
  { key: "week", label: "Cette semaine" },
  { key: "month", label: "Ce mois" },
  { key: "year", label: "Cette annee" },
  { key: "custom", label: "Personnalise" },
];

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { period?: string; date_from?: string; date_to?: string };
}) {
  const supabase = createSupabaseServerClient();
  const today = new Date();
  const historyStart = format(subMonths(today, 13), "yyyy-MM-dd");

  const selectedPeriod = (searchParams.period as Period | "custom") ?? "day";
  const range =
    selectedPeriod === "custom" && searchParams.date_from && searchParams.date_to
      ? getCustomRange(searchParams.date_from, searchParams.date_to)
      : getPeriodRange((selectedPeriod === "custom" ? "day" : selectedPeriod) as Period, today);

  const [
    { data: tickets, error: ticketsError },
    { data: productionLogs, error: productionError },
    { data: stockLevels, error: stockLevelsError },
    { data: products, error: productsError },
    { data: recentMovements, error: movementsError },
    { count: clientsCount, error: clientsError },
  ] = await Promise.all([
    supabase
      .from("weighbridge_tickets")
      .select("*, clients(id, name), products(id, name, unit)")
      .gte("ticket_date", historyStart)
      .order("ticket_date", { ascending: false }),
    supabase
      .from("production_logs")
      .select("*, products(id, name, unit)")
      .gte("production_date", historyStart),
    supabase.from("stock_levels").select("*, products(id, name, unit)"),
    supabase.from("products").select("*").eq("is_active", true),
    supabase
      .from("stock_movements")
      .select("product_id, movement_date, quantity_kg")
      .gte("movement_date", format(subMonths(today, 1), "yyyy-MM-dd")),
    supabase.from("clients").select("id", { count: "exact", head: true }).eq("is_active", true),
  ]);

  const dataErrors = [
    logQueryError("Bons de pesee", ticketsError),
    logQueryError("Production", productionError),
    logQueryError("Stocks", stockLevelsError),
    logQueryError("Produits", productsError),
    logQueryError("Mouvements de stock", movementsError),
    logQueryError("Clients", clientsError),
  ].filter((e): e is NonNullable<typeof e> => e !== null);

  const allTickets = (tickets ?? []) as unknown as WeighbridgeTicket[];
  const allProduction = (productionLogs ?? []) as unknown as ProductionLog[];
  const stocks = (stockLevels ?? []) as unknown as StockLevel[];
  const productList = (products ?? []) as Product[];
  const movements = recentMovements ?? [];

  const periodTickets = allTickets.filter((t) => isDateInRange(t.ticket_date, range.start, range.end));
  const periodProduction = allProduction.filter((l) => isDateInRange(l.production_date, range.start, range.end));

  const entryOps = ["Entree", "Decharge"];
  const entries = periodTickets.filter((t) => entryOps.includes(t.operation));
  const exits = periodTickets.filter((t) => t.operation === "Sortie");
  const split = splitByTruckType(periodTickets);

  const machineStats = groupProductionByMachine(periodProduction);
  const concasseur = machineStats.find((m) => m.machine === "Concasseur");
  const cribleur = machineStats.find((m) => m.machine === "Cribleur");

  const topClients = groupTonnageByClient(periodTickets).slice(0, 5);
  const topProducts = groupTonnageByProduct(periodTickets).slice(0, 5);

  const totalStockKg = stocks.reduce((acc, s) => acc + s.current_stock_kg, 0);

  const stockAlerts = computeStockAlerts(stocks, productList);
  const todayLogs = allProduction.filter((l) => l.production_date === format(today, "yyyy-MM-dd"));
  const last90Start = subMonths(today, 3);
  const recentLogs = allProduction.filter((l) => isDateInRange(l.production_date, last90Start, today));
  const productionAlerts = computeProductionAlerts(todayLogs, recentLogs);
  const alerts = [...stockAlerts, ...productionAlerts];

  const last30Tickets = allTickets.filter((t) => isDateInRange(t.ticket_date, subMonths(today, 1), today));
  const dailyChartData: { date: string; tonnesTpf: number; tonnesExterieur: number }[] = [];
  const salesTrend: { label: string; value: number }[] = [];
  const productionTrend: { label: string; value: number }[] = [];
  const entriesTrend: { label: string; value: number }[] = [];

  for (let i = 29; i >= 0; i--) {
    const day = new Date(today);
    day.setDate(day.getDate() - i);
    const dayStr = format(day, "yyyy-MM-dd");
    const label = format(day, "dd/MM");
    const dayTickets = last30Tickets.filter((t) => t.ticket_date === dayStr);
    const dayProd = allProduction.filter((l) => l.production_date === dayStr);

    if (i < 14) {
      dailyChartData.push({
        date: label,
        tonnesTpf: Number(kgToTons(sumNetWeightKg(dayTickets.filter((t) => t.truck_type === "TPF"))).toFixed(2)),
        tonnesExterieur: Number(kgToTons(sumNetWeightKg(dayTickets.filter((t) => t.truck_type === "Exterieur"))).toFixed(2)),
      });
    }

    salesTrend.push({ label, value: Number(kgToTons(sumNetWeightKg(dayTickets.filter((t) => t.operation === "Sortie"))).toFixed(2)) });
    entriesTrend.push({ label, value: Number(kgToTons(sumNetWeightKg(dayTickets.filter((t) => entryOps.includes(t.operation)))).toFixed(2)) });
    productionTrend.push({ label, value: Number(kgToTons(dayProd.reduce((acc, l) => acc + (l.tonnage_declared_kg ?? 0), 0)).toFixed(2)) });
  }

  const stockTrend = computeStockHistory(movements, totalStockKg, 30, today);

  const rangeLabel = `${format(range.start, "dd/MM/yyyy")} - ${format(range.end, "dd/MM/yyyy")}`;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Tableau de bord</h1>
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Vue d&apos;ensemble en temps reel de l&apos;activite du site TPF Recyclage.
          </p>
        </div>
      </div>

      <DataErrorBanner errors={dataErrors} />

      <div className="card space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <Link
              key={preset.key}
              href={preset.key === "custom" ? "#custom-range" : `/dashboard?period=${preset.key}`}
              className={
                selectedPeriod === preset.key ? "btn-primary" : "btn-secondary"
              }
            >
              {preset.label}
            </Link>
          ))}
        </div>
        <form id="custom-range" className="flex flex-wrap items-end gap-3" method="get">
          <input type="hidden" name="period" value="custom" />
          <div>
            <label className="label">Du</label>
            <input type="date" name="date_from" defaultValue={searchParams.date_from} className="input" />
          </div>
          <div>
            <label className="label">Au</label>
            <input type="date" name="date_to" defaultValue={searchParams.date_to} className="input" />
          </div>
          <button type="submit" className="btn-secondary">Appliquer</button>
        </form>
        <p className="text-xs text-gray-500 dark:text-slate-400">Periode affichee : {rangeLabel}</p>
      </div>

      <DailySummary
        tickets={allTickets}
        production={allProduction}
        stockAlertsCount={stockAlerts.length}
        clientsCount={clientsCount ?? 0}
      />

      <AlertsPanel alerts={alerts} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Camions (periode)" value={String(countUniqueTrucks(periodTickets))} icon={<IconTruck />} sublabel={`TPF: ${countUniqueTrucks(periodTickets.filter((t) => t.truck_type === "TPF"))} - Ext: ${countUniqueTrucks(periodTickets.filter((t) => t.truck_type === "Exterieur"))}`} />
        <KpiCard label="Tonnes entrees" value={formatTons(sumNetWeightKg(entries))} accent="blue" />
        <KpiCard label="Tonnes sorties" value={formatTons(sumNetWeightKg(exits))} accent="green" />
        <KpiCard label="Production declaree" value={formatTons(periodProduction.reduce((acc, l) => acc + (l.tonnage_declared_kg ?? 0), 0))} icon={<IconFactory />} />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Stock theorique total" value={formatTons(totalStockKg)} icon={<IconBoxes />} />
        <KpiCard label="Clients actifs" value={String(clientsCount ?? 0)} icon={<IconUsers />} sublabel={`${countUniqueClients(periodTickets)} ayant livre sur la periode`} />
        <KpiCard label="Passages TPF" value={String(split.tpf.passages)} sublabel={formatTons(split.tpf.tonnageKg)} />
        <KpiCard label="Passages exterieurs" value={String(split.exterieur.passages)} sublabel={formatTons(split.exterieur.tonnageKg)} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <KpiCard
          label="Rendement concasseur"
          value={`${(concasseur?.yieldPerHour ?? 0).toFixed(0)} kg/h`}
          sublabel={`Disponibilite ${(concasseur?.availabilityPercent ?? 0).toFixed(0)}%`}
        />
        <KpiCard
          label="Rendement cribleur"
          value={`${(cribleur?.yieldPerHour ?? 0).toFixed(0)} kg/h`}
          sublabel={`Disponibilite ${(cribleur?.availabilityPercent ?? 0).toFixed(0)}%`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-gray-700 dark:text-slate-300">Evolution des ventes (30 jours)</h3>
          <TrendLineChart data={salesTrend} name="Ventes (t)" color="#1E8A5B" />
        </div>
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-gray-700 dark:text-slate-300">Evolution de la production (30 jours)</h3>
          <TrendLineChart data={productionTrend} name="Production (t)" color="#8C939B" />
        </div>
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-gray-700 dark:text-slate-300">Evolution des entrees (30 jours)</h3>
          <TrendLineChart data={entriesTrend} name="Entrees (t)" color="#0B3D63" />
        </div>
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-gray-700 dark:text-slate-300">Evolution des stocks (30 jours)</h3>
          <TrendLineChart data={stockTrend} name="Stock total (t)" color="#B45309" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-gray-700 dark:text-slate-300">Tonnage journalier (14 derniers jours)</h3>
          <DailyTonnageChart data={dailyChartData} />
        </div>
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-gray-700 dark:text-slate-300">Repartition TPF / exterieur (periode)</h3>
          <TruckTypePieChart tpfTon={kgToTons(split.tpf.tonnageKg)} exterieurTon={kgToTons(split.exterieur.tonnageKg)} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-gray-700 dark:text-slate-300">Produits les plus vendus (periode)</h3>
          <TopProductsChart data={topProducts.map((p) => ({ name: p.name, tonnage: Number(kgToTons(p.tonnageKg).toFixed(2)) }))} />
        </div>
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-gray-700 dark:text-slate-300">Meilleurs clients (periode)</h3>
          <ul className="divide-y divide-gray-100 dark:divide-slate-700">
            {topClients.map((c) => (
              <li key={c.name} className="flex items-center justify-between py-2 text-sm">
                <span className="font-medium text-gray-700 dark:text-slate-300">{c.name}</span>
                <span className="text-gray-500 dark:text-slate-400">{formatTons(c.tonnageKg)} - {c.passages} passages</span>
              </li>
            ))}
            {topClients.length === 0 && <li className="py-4 text-center text-gray-400 dark:text-slate-500">Aucune donnee.</li>}
          </ul>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <h3 className="border-b border-gray-100 p-4 text-sm font-semibold text-gray-700 dark:border-slate-700 dark:text-slate-300">
          Stock theorique par produit
        </h3>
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
                <td colSpan={3} className="py-6 text-center text-gray-400 dark:text-slate-500">Aucun stock initialise.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
