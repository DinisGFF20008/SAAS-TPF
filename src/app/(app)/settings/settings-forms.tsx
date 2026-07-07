"use client";

import { useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { ROLE_LABELS, type UserRole } from "@/lib/types";

type ActionResult = { error?: string; success?: boolean } | void;

export function RoleSelectForm({
  userId,
  currentRole,
  action,
}: {
  userId: string;
  currentRole: UserRole;
  action: (formData: FormData) => Promise<ActionResult>;
}) {
  const [isPending, startTransition] = useTransition();
  const [role, setRole] = useState(currentRole);

  function handleChange(newRole: UserRole) {
    setRole(newRole);
    const formData = new FormData();
    formData.set("user_id", userId);
    formData.set("role", newRole);
    startTransition(() => {
      action(formData);
    });
  }

  return (
    <select
      className="input"
      value={role}
      disabled={isPending}
      onChange={(e) => handleChange(e.target.value as UserRole)}
    >
      {Object.entries(ROLE_LABELS).map(([value, label]) => (
        <option key={value} value={value}>{label}</option>
      ))}
    </select>
  );
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending ? "..." : label}
    </button>
  );
}

export function ProductForm({
  action,
}: {
  action: (formData: FormData) => Promise<ActionResult>;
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
    <form key={key} action={handleSubmit} className="flex flex-wrap items-end gap-3">
      <div>
        <label className="label">Nom du produit</label>
        <input name="name" required className="input" />
      </div>
      <div>
        <label className="label">Unite</label>
        <input name="unit" defaultValue="kg" required className="input w-24" />
      </div>
      <div>
        <label className="label">Prix / tonne (EUR)</label>
        <input type="number" step="0.01" min="0" name="price_per_ton" className="input w-32" />
      </div>
      <SubmitButton label="Ajouter" />
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

export function PriceInlineForm({
  productId,
  currentPrice,
  action,
}: {
  productId: string;
  currentPrice: number | null;
  action: (formData: FormData) => Promise<ActionResult>;
}) {
  const [isPending, startTransition] = useTransition();
  const [value, setValue] = useState(currentPrice?.toString() ?? "");

  function handleBlur() {
    const formData = new FormData();
    formData.set("id", productId);
    formData.set("price_per_ton", value);
    startTransition(() => {
      action(formData);
    });
  }

  return (
    <input
      type="number"
      step="0.01"
      min="0"
      className="input w-28"
      value={value}
      disabled={isPending}
      onChange={(e) => setValue(e.target.value)}
      onBlur={handleBlur}
    />
  );
}
