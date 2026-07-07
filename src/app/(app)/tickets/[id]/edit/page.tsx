import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NewTicketForm } from "../../new/new-ticket-form";
import { updateTicketAction } from "../../actions";
import type { WeighbridgeTicket } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function EditTicketPage({ params }: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();

  const [{ data: ticket }, { data: clients }, { data: products }] = await Promise.all([
    supabase.from("weighbridge_tickets").select("*").eq("id", params.id).maybeSingle(),
    supabase.from("clients").select("id, name").eq("is_active", true).order("name"),
    supabase.from("products").select("id, name").eq("is_active", true).order("name"),
  ]);

  if (!ticket) {
    notFound();
  }

  const t = ticket as WeighbridgeTicket;
  const boundAction = updateTicketAction.bind(null, t.id);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Modifier le bon {t.ticket_number}</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400">
          La correction du stock theorique est appliquee automatiquement.
        </p>
      </div>

      <NewTicketForm
        clients={clients ?? []}
        products={products ?? []}
        action={boundAction}
        submitLabel="Enregistrer les modifications"
        initial={{
          ticket_number: t.ticket_number,
          ticket_date: t.ticket_date,
          ticket_time: t.ticket_time,
          client_id: t.client_id,
          carrier: t.carrier,
          plate: t.plate,
          truck_type: t.truck_type,
          operation: t.operation,
          product_id: t.product_id,
          price_per_ton: t.price_per_ton,
          gross_weight_kg: t.gross_weight_kg,
          tare_weight_kg: t.tare_weight_kg,
          net_weight_kg: t.net_weight_kg,
          operator: t.operator,
          observations: t.observations,
        }}
      />
    </div>
  );
}
