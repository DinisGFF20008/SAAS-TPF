import { formatTons } from "@/lib/calculations";
import type { StockLevel } from "@/lib/types";

function getStatus(current: number, min: number | null, max: number | null) {
  if (min !== null && current <= min) return "red" as const;
  if (min !== null && current <= min * 1.15) return "orange" as const;
  if (max !== null && current >= max) return "orange" as const;
  return "green" as const;
}

const BAR_COLORS = {
  green: "bg-tpf-green",
  orange: "bg-amber-500",
  red: "bg-red-500",
};

const LABEL_COLORS = {
  green: "text-tpf-green",
  orange: "text-amber-600",
  red: "text-red-600",
};

export function StockCard({
  level,
  minStockKg,
  maxStockKg,
}: {
  level: StockLevel;
  minStockKg: number | null;
  maxStockKg: number | null;
}) {
  const current = level.current_stock_kg;
  const status = getStatus(current, minStockKg, maxStockKg);
  const scaleMax = maxStockKg ?? Math.max(current, (minStockKg ?? 0) * 2, 1);
  const percent = Math.min((current / scaleMax) * 100, 100);

  return (
    <div className="card animate-fade-in space-y-3 p-4">
      <div className="flex items-start justify-between">
        <h3 className="font-semibold text-gray-900 dark:text-slate-100">{level.products?.name ?? "Produit"}</h3>
        <span className={`badge ${status === "green" ? "bg-tpf-green-light text-tpf-green" : status === "orange" ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40" : "bg-red-50 text-red-600 dark:bg-red-950/40"}`}>
          {status === "green" ? "OK" : status === "orange" ? "Surveiller" : "Critique"}
        </span>
      </div>

      <p className={`text-2xl font-bold ${LABEL_COLORS[status]}`}>{formatTons(current)}</p>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-slate-700">
        <div
          className={`h-full rounded-full transition-all ${BAR_COLORS[status]}`}
          style={{ width: `${Math.max(percent, 3)}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-gray-500 dark:text-slate-400">
        <span>Min : {minStockKg !== null ? formatTons(minStockKg) : "-"}</span>
        <span className="text-right">Max : {maxStockKg !== null ? formatTons(maxStockKg) : "-"}</span>
      </div>

      <p className="text-xs text-gray-400 dark:text-slate-500">
        Maj : {new Date(level.updated_at).toLocaleString("fr-FR")}
      </p>
    </div>
  );
}
