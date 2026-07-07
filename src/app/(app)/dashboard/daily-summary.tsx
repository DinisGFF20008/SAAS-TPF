import { computeDailySummary, formatTons } from "@/lib/calculations";
import type { ProductionLog, WeighbridgeTicket } from "@/lib/types";

export function DailySummary({
  tickets,
  production,
  stockAlertsCount,
  clientsCount,
  dateStr,
}: {
  tickets: WeighbridgeTicket[];
  production: ProductionLog[];
  stockAlertsCount: number;
  clientsCount: number;
  dateStr?: string;
}) {
  const summary = computeDailySummary(tickets, production, dateStr);

  return (
    <div className="card animate-fade-in space-y-4 border-l-4 border-l-tpf-blue p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-gray-900 dark:text-slate-100">
          Resume du jour - {summary.date.split("-").reverse().join("/")}
        </h2>
        <span className="badge bg-tpf-blue/10 text-tpf-blue">Lecture en 30 secondes</span>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <Metric label="Entrees" value={formatTons(summary.entriesKg)} />
        <Metric label="Sorties" value={formatTons(summary.exitsKg)} />
        <Metric label="Production" value={formatTons(summary.productionKg)} />
        <Metric label="Camions" value={`${summary.trucksCount}`} sub={`TPF ${summary.tpfPassages} / Ext ${summary.exteriorPassages}`} />
        <Metric label="Clients" value={`${clientsCount}`} sub={`${summary.clientsCount} actifs aujourd'hui`} />
        <Metric label="Alertes" value={`${stockAlertsCount}`} sub="stock" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p className="text-xs font-semibold uppercase text-gray-500 dark:text-slate-400">Produit du jour</p>
          <p className="text-sm text-gray-800 dark:text-slate-200">
            {summary.topProduct ? `${summary.topProduct.name} - ${formatTons(summary.topProduct.tonnageKg)}` : "-"}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-gray-500 dark:text-slate-400">Client du jour</p>
          <p className="text-sm text-gray-800 dark:text-slate-200">
            {summary.topClient ? `${summary.topClient.name} - ${formatTons(summary.topClient.tonnageKg)}` : "-"}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-gray-500 dark:text-slate-400">Machines actives</p>
          <p className="text-sm text-gray-800 dark:text-slate-200">
            {summary.machineStats.length === 0
              ? "-"
              : summary.machineStats
                  .map((m) => `${m.machine} ${m.yieldPerHour.toFixed(0)} kg/h (dispo ${m.availabilityPercent.toFixed(0)}%)`)
                  .join(" - ")}
          </p>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-gray-500 dark:text-slate-400">{label}</p>
      <p className="text-lg font-bold text-gray-900 dark:text-slate-100">{value}</p>
      {sub && <p className="text-xs text-gray-500 dark:text-slate-400">{sub}</p>}
    </div>
  );
}
