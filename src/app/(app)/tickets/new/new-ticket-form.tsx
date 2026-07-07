"use client";

import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-success">
      {pending ? "Enregistrement..." : label}
    </button>
  );
}

export interface TicketFormInitialValues {
  ticket_number: string;
  ticket_date: string;
  ticket_time: string;
  client_id: string | null;
  carrier: string | null;
  plate: string;
  truck_type: string;
  operation: string;
  product_id: string;
  price_per_ton: number | null;
  gross_weight_kg: number;
  tare_weight_kg: number;
  net_weight_kg: number;
  operator: string | null;
  observations: string | null;
}

export function NewTicketForm({
  clients,
  products,
  suggestedNumber,
  action,
  initial,
  submitLabel = "Enregistrer le bon",
}: {
  clients: { id: string; name: string }[];
  products: { id: string; name: string }[];
  suggestedNumber?: string;
  action: (formData: FormData) => Promise<{ error?: string } | void>;
  initial?: TicketFormInitialValues;
  submitLabel?: string;
}) {
  const [gross, setGross] = useState(initial ? String(initial.gross_weight_kg) : "");
  const [tare, setTare] = useState(initial ? String(initial.tare_weight_kg) : "");
  const [net, setNet] = useState(initial ? String(initial.net_weight_kg) : "");
  const [error, setError] = useState<string | null>(null);

  const computedNet = useMemo(() => {
    const g = parseFloat(gross);
    const t = parseFloat(tare);
    if (Number.isNaN(g) || Number.isNaN(t)) return null;
    return Math.max(g - t, 0);
  }, [gross, tare]);

  async function handleSubmit(formData: FormData) {
    setError(null);
    const result = await action(formData);
    if (result?.error) {
      setError(result.error);
    }
  }

  return (
    <form action={handleSubmit} className="card space-y-6 p-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="label">Numero de bon</label>
          <input name="ticket_number" defaultValue={initial?.ticket_number ?? suggestedNumber} required className="input" />
        </div>
        <div>
          <label className="label">Date</label>
          <input type="date" name="ticket_date" defaultValue={initial?.ticket_date ?? new Date().toISOString().slice(0, 10)} required className="input" />
        </div>
        <div>
          <label className="label">Heure</label>
          <input type="time" name="ticket_time" defaultValue={initial?.ticket_time?.slice(0, 5) ?? new Date().toISOString().slice(11, 16)} required className="input" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="label">Client</label>
          <select name="client_id" className="input" defaultValue={initial?.client_id ?? ""}>
            <option value="">Aucun / non renseigne</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Transporteur</label>
          <input name="carrier" defaultValue={initial?.carrier ?? ""} className="input" placeholder="Nom du transporteur" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="label">Immatriculation</label>
          <input name="plate" defaultValue={initial?.plate ?? ""} required className="input" placeholder="AB-123-CD" />
        </div>
        <div>
          <label className="label">Type de camion</label>
          <select name="truck_type" className="input" defaultValue={initial?.truck_type ?? "Exterieur"}>
            <option value="TPF">TPF</option>
            <option value="Exterieur">Exterieur</option>
          </select>
        </div>
        <div>
          <label className="label">Operation</label>
          <select name="operation" className="input" defaultValue={initial?.operation ?? "Entree"}>
            <option value="Entree">Entree</option>
            <option value="Sortie">Sortie</option>
            <option value="Decharge">Decharge</option>
            <option value="Production">Production</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="label">Produit</label>
          <select name="product_id" required className="input" defaultValue={initial?.product_id ?? ""}>
            <option value="">Selectionner...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Prix a la tonne (optionnel, EUR)</label>
          <input type="number" step="0.01" min="0" name="price_per_ton" defaultValue={initial?.price_per_ton ?? ""} className="input" placeholder="8.50" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="label">Poids brut (kg)</label>
          <input
            type="number"
            step="1"
            min="0"
            name="gross_weight_kg"
            required
            className="input"
            value={gross}
            onChange={(e) => setGross(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Tare (kg)</label>
          <input
            type="number"
            step="1"
            min="0"
            name="tare_weight_kg"
            required
            className="input"
            value={tare}
            onChange={(e) => setTare(e.target.value)}
          />
        </div>
        <div>
          <label className="label">
            Poids net (kg) <span className="text-gray-400 dark:text-slate-500">- laisser vide pour calcul auto</span>
          </label>
          <input
            type="number"
            step="1"
            min="0"
            name="net_weight_kg"
            className="input"
            value={net}
            onChange={(e) => setNet(e.target.value)}
            placeholder={computedNet !== null ? computedNet.toString() : ""}
          />
          {computedNet !== null && (
            <p className="mt-1 text-xs text-tpf-green">
              Net calcule automatiquement : {computedNet.toLocaleString("fr-FR")} kg
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="label">Operateur</label>
          <input name="operator" defaultValue={initial?.operator ?? ""} className="input" placeholder="Nom de l'operateur bascule" />
        </div>
        <div>
          <label className="label">Observations</label>
          <input name="observations" defaultValue={initial?.observations ?? ""} className="input" placeholder="Remarques eventuelles" />
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <div className="flex justify-end gap-3">
        <SubmitButton label={submitLabel} />
      </div>
    </form>
  );
}
