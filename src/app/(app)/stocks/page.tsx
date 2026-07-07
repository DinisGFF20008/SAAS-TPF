import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatTons } from "@/lib/calculations";
import type { StockLevel, StockMovement } from "@/lib/types";
import { StockCorrectionForm, InitialStockForm } from "./stock-forms";
import { correctStockAction, setInitialStockAction } from "./actions";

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

  const [{ data: products }, { data: levels }, { data: movements }] = await Promise.all([
    supabase.from("products").select("id, name").eq("is_active", true).order("name"),
    supabase.from("stock_levels").select("*, products(id, name, unit)").order("product_id"),
    supabase
      .from("stock_movements")
      .select("*, products(id, name, unit)")
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const stockLevels = (levels ?? []) as unknown as StockLevel[];
  const stockMovements = (movements ?? []) as unknown as StockMovement[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Stocks</h1>
        <p className="text-sm text-gray-500">Stock theorique par produit, calcule a partir des mouvements.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stockLevels.map((level) => (
          <div key={level.id} className="card p-4">
            <p className="text-xs font-semibold uppercase text-gray-500">
              {level.products?.name ?? "Produit"}
            </p>
            <p className="mt-1 text-xl font-bold text-tpf-blue">{formatTons(level.current_stock_kg)}</p>
            <p className="text-xs text-gray-500">Initial : {formatTons(level.initial_stock_kg)}</p>
            {level.last_correction_at && (
              <p className="mt-1 text-xs text-amber-600">
                Derniere correction : {new Date(level.last_correction_at).toLocaleDateString("fr-FR")}
              </p>
            )}
          </div>
        ))}
        {stockLevels.length === 0 && (
          <p className="col-span-full text-sm text-gray-400">
            Aucun stock initialise. Utilisez le formulaire ci-dessous pour demarrer le suivi.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <InitialStockForm products={products ?? []} action={setInitialStockAction} />
        <StockCorrectionForm products={products ?? []} action={correctStockAction} />
      </div>

      <div className="card overflow-x-auto">
        <h2 className="border-b border-gray-100 p-4 text-lg font-semibold text-gray-900">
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
                <td colSpan={6} className="py-8 text-center text-gray-400">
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
