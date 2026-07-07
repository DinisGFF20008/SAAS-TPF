"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending ? "Enregistrement..." : label}
    </button>
  );
}

type ActionResult = { error?: string; success?: boolean } | void;

export function StockCorrectionForm({
  products,
  action,
}: {
  products: { id: string; name: string }[];
  action: (formData: FormData) => Promise<ActionResult>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [key, setKey] = useState(0);

  async function handleSubmit(formData: FormData) {
    setError(null);
    setSuccess(false);
    const result = await action(formData);
    if (result?.error) setError(result.error);
    else {
      setSuccess(true);
      setKey((k) => k + 1);
    }
  }

  return (
    <form key={key} action={handleSubmit} className="card space-y-4 p-6">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">Correction manuelle apres inventaire</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="label">Produit</label>
          <select name="product_id" required className="input">
            <option value="">Selectionner...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Stock reel constate (kg)</label>
          <input type="number" step="1" min="0" name="real_stock_kg" required className="input" />
        </div>
        <div>
          <label className="label">Notes</label>
          <input name="notes" className="input" placeholder="Ex: inventaire annuel" />
        </div>
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      {success && <p className="rounded-lg bg-tpf-green-light px-3 py-2 text-sm text-tpf-green">Correction appliquee.</p>}
      <div className="flex justify-end">
        <SubmitButton label="Appliquer la correction" />
      </div>
    </form>
  );
}

export function InitialStockForm({
  products,
  action,
}: {
  products: { id: string; name: string }[];
  action: (formData: FormData) => Promise<ActionResult>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [key, setKey] = useState(0);

  async function handleSubmit(formData: FormData) {
    setError(null);
    setSuccess(false);
    const result = await action(formData);
    if (result?.error) setError(result.error);
    else {
      setSuccess(true);
      setKey((k) => k + 1);
    }
  }

  return (
    <form key={key} action={handleSubmit} className="card space-y-4 p-6">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">Definir le stock initial</h2>
      <p className="text-xs text-gray-500 dark:text-slate-400">A utiliser une seule fois lors de la mise en route pour un produit.</p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="label">Produit</label>
          <select name="product_id" required className="input">
            <option value="">Selectionner...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Stock initial (kg)</label>
          <input type="number" step="1" min="0" name="initial_stock_kg" required className="input" />
        </div>
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      {success && <p className="rounded-lg bg-tpf-green-light px-3 py-2 text-sm text-tpf-green">Stock initial enregistre.</p>}
      <div className="flex justify-end">
        <SubmitButton label="Enregistrer" />
      </div>
    </form>
  );
}

export function ThresholdsForm({
  products,
  action,
}: {
  products: { id: string; name: string; min_stock_kg: number | null; max_stock_kg: number | null }[];
  action: (formData: FormData) => Promise<ActionResult>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const selected = products.find((p) => p.id === selectedId);

  async function handleSubmit(formData: FormData) {
    setError(null);
    setSuccess(false);
    const result = await action(formData);
    if (result?.error) setError(result.error);
    else setSuccess(true);
  }

  return (
    <form action={handleSubmit} className="card space-y-4 p-6">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">Seuils min / max (alertes stock)</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="label">Produit</label>
          <select
            name="product_id"
            required
            className="input"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            <option value="">Selectionner...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Stock minimum (kg)</label>
          <input
            type="number"
            step="1"
            min="0"
            name="min_stock_kg"
            className="input"
            key={`min-${selectedId}`}
            defaultValue={selected?.min_stock_kg ?? ""}
          />
        </div>
        <div>
          <label className="label">Stock maximum (kg)</label>
          <input
            type="number"
            step="1"
            min="0"
            name="max_stock_kg"
            className="input"
            key={`max-${selectedId}`}
            defaultValue={selected?.max_stock_kg ?? ""}
          />
        </div>
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      {success && <p className="rounded-lg bg-tpf-green-light px-3 py-2 text-sm text-tpf-green">Seuils enregistres.</p>}
      <div className="flex justify-end">
        <SubmitButton label="Enregistrer les seuils" />
      </div>
    </form>
  );
}
