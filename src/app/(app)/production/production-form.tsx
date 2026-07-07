"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-success">
      {pending ? "Enregistrement..." : "Declarer la production"}
    </button>
  );
}

export function ProductionForm({
  products,
  action,
}: {
  products: { id: string; name: string }[];
  action: (formData: FormData) => Promise<{ error?: string; success?: boolean } | void>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [key, setKey] = useState(0);

  async function handleSubmit(formData: FormData) {
    setError(null);
    setSuccess(false);
    const result = await action(formData);
    if (result?.error) {
      setError(result.error);
    } else {
      setSuccess(true);
      setKey((k) => k + 1);
    }
  }

  return (
    <form key={key} action={handleSubmit} className="card space-y-4 p-6">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">Declarer la production du jour</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="label">Date</label>
          <input type="date" name="production_date" defaultValue={new Date().toISOString().slice(0, 10)} required className="input" />
        </div>
        <div>
          <label className="label">Machine</label>
          <select name="machine" required className="input" defaultValue="Concasseur">
            <option value="Concasseur">Concasseur</option>
            <option value="Cribleur">Cribleur</option>
            <option value="Autre">Autre</option>
          </select>
        </div>
        <div>
          <label className="label">Produit fabrique</label>
          <select name="product_id" required className="input">
            <option value="">Selectionner...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="label">Heure debut</label>
          <input type="time" name="start_time" required className="input" />
        </div>
        <div>
          <label className="label">Heure fin</label>
          <input type="time" name="end_time" required className="input" />
        </div>
        <div>
          <label className="label">Tonnage produit (kg)</label>
          <input type="number" step="1" min="0" name="tonnage_declared_kg" required className="input" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="label">Nombre d&apos;arrets</label>
          <input type="number" step="1" min="0" name="stops_count" defaultValue={0} className="input" />
        </div>
        <div>
          <label className="label">Temps d&apos;arret (minutes)</label>
          <input type="number" step="1" min="0" name="downtime_minutes" defaultValue={0} className="input" />
        </div>
        <div>
          <label className="label">Cause de l&apos;arret</label>
          <input name="downtime_cause" className="input" placeholder="Ex: bourrage tapis, entretien..." />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="label">Operateur</label>
          <input name="operator" className="input" />
        </div>
        <div>
          <label className="label">Observation</label>
          <select name="observation" className="input" defaultValue="Normal">
            <option value="Normal">Normal</option>
            <option value="Panne">Panne</option>
            <option value="Arret">Arret</option>
            <option value="Bourrage">Bourrage</option>
            <option value="Entretien">Entretien</option>
            <option value="Manque_matiere">Manque de matiere</option>
          </select>
        </div>
        <div>
          <label className="label">Notes</label>
          <input name="notes" className="input" placeholder="Details supplementaires" />
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      {success && <p className="rounded-lg bg-tpf-green-light px-3 py-2 text-sm text-tpf-green">Production enregistree.</p>}

      <div className="flex justify-end">
        <SubmitButton />
      </div>
    </form>
  );
}
