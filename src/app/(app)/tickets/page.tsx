import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUserAndProfile, canWrite, isAdmin } from "@/lib/auth";
import { splitByTruckType, formatTons } from "@/lib/calculations";
import type { WeighbridgeTicket } from "@/lib/types";
import { deleteTicketAction } from "./actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { DataErrorBanner, logQueryError } from "@/components/data-error-banner";

export const dynamic = "force-dynamic";

const OPERATION_BADGES: Record<string, string> = {
  Entree: "bg-blue-50 text-blue-700",
  Sortie: "bg-tpf-green-light text-tpf-green",
  Decharge: "bg-amber-50 text-amber-700",
  Production: "bg-purple-50 text-purple-700",
};

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: {
    date_from?: string;
    date_to?: string;
    client_id?: string;
    product_id?: string;
    truck_type?: string;
    operation?: string;
    ticket_number?: string;
  };
}) {
  const supabase = createSupabaseServerClient();
  const { profile } = await getCurrentUserAndProfile();
  const canEdit = canWrite(profile?.role);
  const canDelete = isAdmin(profile?.role);

  const [
    { data: clients, error: clientsError },
    { data: products, error: productsError },
  ] = await Promise.all([
    supabase.from("clients").select("id, name").order("name"),
    supabase.from("products").select("id, name").order("name"),
  ]);

  let query = supabase
    .from("weighbridge_tickets")
    .select("*, clients(id, name), products(id, name, unit)")
    .order("ticket_date", { ascending: false })
    .order("ticket_time", { ascending: false });

  if (searchParams.date_from) query = query.gte("ticket_date", searchParams.date_from);
  if (searchParams.date_to) query = query.lte("ticket_date", searchParams.date_to);
  if (searchParams.client_id) query = query.eq("client_id", searchParams.client_id);
  if (searchParams.product_id) query = query.eq("product_id", searchParams.product_id);
  if (searchParams.truck_type) query = query.eq("truck_type", searchParams.truck_type);
  if (searchParams.operation) query = query.eq("operation", searchParams.operation);
  if (searchParams.ticket_number) query = query.ilike("ticket_number", `%${searchParams.ticket_number}%`);

  const { data: tickets, error } = await query.limit(500);
  const list = (tickets ?? []) as unknown as WeighbridgeTicket[];
  const split = splitByTruckType(list);

  const dataErrors = [
    logQueryError("Bons de pesee", error),
    logQueryError("Clients", clientsError),
    logQueryError("Produits", productsError),
  ].filter((e): e is NonNullable<typeof e> => e !== null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Bons de pesee</h1>
          <p className="text-sm text-gray-500 dark:text-slate-400">Consultez et filtrez l&apos;ensemble des bons enregistres.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/tickets/scan" className="btn-secondary">
            Scanner un bon
          </Link>
          <Link href="/tickets/new" className="btn-primary">
            + Ajouter un bon
          </Link>
        </div>
      </div>

      <DataErrorBanner errors={dataErrors} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-gray-500 dark:text-slate-400">Tonnage TPF</p>
          <p className="text-xl font-bold text-tpf-blue">{formatTons(split.tpf.tonnageKg)}</p>
          <p className="text-xs text-gray-500 dark:text-slate-400">{split.tpf.passages} passages</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-gray-500 dark:text-slate-400">Tonnage exterieur</p>
          <p className="text-xl font-bold text-gray-700 dark:text-slate-300">{formatTons(split.exterieur.tonnageKg)}</p>
          <p className="text-xs text-gray-500 dark:text-slate-400">{split.exterieur.passages} passages</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-gray-500 dark:text-slate-400">Total bons</p>
          <p className="text-xl font-bold text-gray-900 dark:text-slate-100">{list.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-gray-500 dark:text-slate-400">Tonnage total</p>
          <p className="text-xl font-bold text-gray-900 dark:text-slate-100">
            {formatTons(split.tpf.tonnageKg + split.exterieur.tonnageKg)}
          </p>
        </div>
      </div>

      <form className="card grid grid-cols-2 gap-3 p-4 md:grid-cols-3 lg:grid-cols-7" method="get">
        <div>
          <label className="label">Du</label>
          <input type="date" name="date_from" defaultValue={searchParams.date_from} className="input" />
        </div>
        <div>
          <label className="label">Au</label>
          <input type="date" name="date_to" defaultValue={searchParams.date_to} className="input" />
        </div>
        <div>
          <label className="label">Client</label>
          <select name="client_id" defaultValue={searchParams.client_id ?? ""} className="input">
            <option value="">Tous</option>
            {clients?.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Produit</label>
          <select name="product_id" defaultValue={searchParams.product_id ?? ""} className="input">
            <option value="">Tous</option>
            {products?.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Type camion</label>
          <select name="truck_type" defaultValue={searchParams.truck_type ?? ""} className="input">
            <option value="">Tous</option>
            <option value="TPF">TPF</option>
            <option value="Exterieur">Exterieur</option>
          </select>
        </div>
        <div>
          <label className="label">Operation</label>
          <select name="operation" defaultValue={searchParams.operation ?? ""} className="input">
            <option value="">Toutes</option>
            <option value="Entree">Entree</option>
            <option value="Sortie">Sortie</option>
            <option value="Decharge">Decharge</option>
            <option value="Production">Production</option>
          </select>
        </div>
        <div>
          <label className="label">N&deg; de bon</label>
          <input type="text" name="ticket_number" defaultValue={searchParams.ticket_number} className="input" placeholder="B-2026-..." />
        </div>
        <div className="col-span-2 flex items-end gap-2 md:col-span-3 lg:col-span-7">
          <button type="submit" className="btn-primary">Filtrer</button>
          <Link href="/tickets" className="btn-secondary">Reinitialiser</Link>
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>Date</th>
              <th>Heure</th>
              <th>N&deg; bon</th>
              <th>Client</th>
              <th>Transporteur</th>
              <th>Immat.</th>
              <th>Type</th>
              <th>Produit</th>
              <th>Operation</th>
              <th>Brut (kg)</th>
              <th>Tare (kg)</th>
              <th>Net (kg)</th>
              <th>Operateur</th>
              {(canEdit || canDelete) && <th></th>}
            </tr>
          </thead>
          <tbody>
            {list.map((t) => (
              <tr key={t.id}>
                <td>{t.ticket_date}</td>
                <td>{t.ticket_time?.slice(0, 5)}</td>
                <td className="font-medium">{t.ticket_number}</td>
                <td>{t.clients?.name ?? "-"}</td>
                <td>{t.carrier ?? "-"}</td>
                <td>{t.plate}</td>
                <td>
                  <span className={`badge ${t.truck_type === "TPF" ? "bg-tpf-blue/10 text-tpf-blue" : "bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-400"}`}>
                    {t.truck_type}
                  </span>
                </td>
                <td>{t.products?.name ?? "-"}</td>
                <td>
                  <span className={`badge ${OPERATION_BADGES[t.operation] ?? "bg-gray-100 dark:bg-slate-700"}`}>{t.operation}</span>
                </td>
                <td>{t.gross_weight_kg.toLocaleString("fr-FR")}</td>
                <td>{t.tare_weight_kg.toLocaleString("fr-FR")}</td>
                <td className="font-semibold">{t.net_weight_kg.toLocaleString("fr-FR")}</td>
                <td>{t.operator ?? "-"}</td>
                {(canEdit || canDelete) && (
                  <td className="whitespace-nowrap">
                    {canEdit && (
                      <Link href={`/tickets/${t.id}/edit`} className="mr-2 text-xs font-medium text-tpf-blue hover:underline">
                        Modifier
                      </Link>
                    )}
                    {canDelete && (
                      <form action={deleteTicketAction} className="inline">
                        <input type="hidden" name="id" value={t.id} />
                        <ConfirmSubmitButton
                          confirmMessage={`Supprimer definitivement le bon ${t.ticket_number} ? Le stock theorique sera recalcule.`}
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Supprimer
                        </ConfirmSubmitButton>
                      </form>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={14} className="py-8 text-center text-gray-400 dark:text-slate-500">
                  {error ? `Erreur: ${error.message}` : "Aucun bon trouve pour ces criteres."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
