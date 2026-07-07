import { createSupabaseServerClient } from "@/lib/supabase/server";
import { computeStockAlerts } from "@/lib/calculations";
import type { Product, StockLevel, StockMovement } from "@/lib/types";
import { AlertsPanel } from "@/components/alerts-panel";
import { StockCard } from "./stock-card";
import { StockCorrectionForm, InitialStockForm, ThresholdsForm } from "./stock-forms";
import { correctStockAction, setInitialStockAction, setStockThresholdsAction } from "./actions";
import { DataErrorBanner, logQueryError } from "@/components/data-error-banner";

export const dynamic = "force-dynamic";

const MOVEMENT_LABELS: Record<string, string> = {
  entree: "Entree",
  sortie: "Sortie",
  production: "Production",
  correction: "Correction",
};

const MOVEMENT_BADGES: Record<string, string> = {
  entree: "bg-blue-50 text-blue-700",
  sortie: "bg-red-50 text-red-600",
  production: "bg-purple-50 text-purple-700",
  correction: "bg-amber-50 text-amber-700",
};

export default async function StocksPage() {
  const supabase = createSupabaseServerClient();

  const [
    { data: products, error: productsError },
    { data: levels, error: levelsError },
    { data: movements, error: movementsError },
  ] = await Promise.all([
    supabase.from("products").select("*").eq("is_active", true).order("name"),
    supabase.from("stock_levels").select("*, products(id, name, unit)").order("product_id"),
    supabase
      .from("stock_movements")
      .select("*, products(id, name, unit)")
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const dataErrors = [
    logQueryError("Produits", productsError),
    logQueryError("Stocks", levelsError),
    logQueryError("Mouvements de stock", movementsError),
  ].filter((e): e is NonNullable<typeof e> => e !== null);

  const productList = (products ?? []) as Product[];
  const productById = new Map(productList.map((p) => [p.id, p]));
  const stockLevels = (levels ?? []) as unknown as StockLevel[];
  const stockMovements = (movements ?? []) as unknown as StockMovement[];
  const stockAlerts = computeStockAlerts(stockLevels, productList);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Stocks</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400">Stock theorique par produit, calcule a partir des mouvements.</p>
      </div>

      <DataErrorBanner errors={dataErrors} />

      <AlertsPanel alerts={stockAlerts} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stockLevels.map((level) => (
          <StockCard
            key={level.id}
            level={level}
            minStockKg={productById.get(level.product_id)?.min_stock_kg ?? null}
            maxStockKg={productById.get(level.product_id)?.max_stock_kg ?? null}
          />
        ))}
        {stockLevels.length === 0 && (
          <p className="col-span-full text-sm text-gray-400 dark:text-slate-500">
            Aucun stock initialise. Utilisez le formulaire ci-dessous pour demarrer le suivi.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <InitialStockForm products={productList} action={setInitialStockAction} />
        <StockCorrectionForm products={productList} action={correctStockAction} />
      </div>

      <ThresholdsForm products={productList} action={setStockThresholdsAction} />

      <div className="card overflow-x-auto">
        <h2 className="border-b border-gray-100 p-4 text-lg font-semibold text-gray-900 dark:border-slate-700 dark:text-slate-100">
          Historique des mouvements
        </h2>
        <table className="table-base">
          <thead>
            <tr>
              <th>Date</th>
              <th>Produit</th>
              <th>Type</th>
              <th>Quantite (kg)</th>
              <th>Reference</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {stockMovements.map((m) => (
              <tr key={m.id}>
                <td>{m.movement_date}</td>
                <td>{m.products?.name ?? "-"}</td>
                <td>
                  <span className={`badge ${MOVEMENT_BADGES[m.movement_type]}`}>
                    {MOVEMENT_LABELS[m.movement_type]}
                  </span>
                </td>
                <td className={m.quantity_kg < 0 ? "font-semibold text-red-600" : "font-semibold text-tpf-green"}>
                  {m.quantity_kg > 0 ? "+" : ""}
                  {m.quantity_kg.toLocaleString("fr-FR")}
                </td>
                <td>{m.reference_type ?? "-"}</td>
                <td className="max-w-xs truncate">{m.notes ?? "-"}</td>
              </tr>
            ))}
            {stockMovements.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-400 dark:text-slate-500">
                  Aucun mouvement enregistre.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
