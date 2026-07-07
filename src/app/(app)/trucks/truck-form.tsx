"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending ? "Ajout..." : "Ajouter le camion"}
    </button>
  );
}

export function TruckForm({
  action,
}: {
  action: (formData: FormData) => Promise<{ error?: string; success?: boolean } | void>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [key, setKey] = useState(0);

  async function handleSubmit(formData: FormData) {
    setError(null);
    const result = await action(formData);
    if (result?.error) setError(result.error);
    else setKey((k) => k + 1);
  }

  return (
    <form key={key} action={handleSubmit} className="card space-y-4 p-6">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">Ajouter un camion</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="label">Immatriculation</label>
          <input name="plate" required className="input" />
        </div>
        <div>
          <label className="label">Type</label>
          <select name="type" className="input" defaultValue="TPF">
            <option value="TPF">TPF</option>
            <option value="Exterieur">Exterieur</option>
          </select>
        </div>
        <div>
          <label className="label">Capacite (kg)</label>
          <input type="number" step="1" min="0" name="capacity_kg" className="input" />
        </div>
        <div>
          <label className="label">Transporteur</label>
          <input name="carrier_name" className="input" />
        </div>
        <div>
          <label className="label">Chauffeur</label>
          <input name="driver_name" className="input" />
        </div>
        <div>
          <label className="label">Notes</label>
          <input name="notes" className="input" />
        </div>
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      <div className="flex justify-end">
        <SubmitButton />
      </div>
    </form>
  );
}
