import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createTicketAction } from "@/app/(app)/tickets/actions";
import { NewTicketForm } from "./new-ticket-form";

export const dynamic = "force-dynamic";

export default async function NewTicketPage() {
  const supabase = createSupabaseServerClient();

  const [{ data: clients }, { data: products }, { count }] = await Promise.all([
    supabase.from("clients").select("id, name").eq("is_active", true).order("name"),
    supabase.from("products").select("id, name").eq("is_active", true).order("name"),
    supabase.from("weighbridge_tickets").select("id", { count: "exact", head: true }),
  ]);

  const today = new Date();
  const suggestedNumber = `B-${today.getFullYear()}-${String((count ?? 0) + 1).padStart(5, "0")}`;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Ajouter un bon de pesee</h1>
        <p className="text-sm text-gray-500">
          Saisie manuelle. Le poids net est calcule automatiquement si non renseigne.
        </p>
      </div>

      <NewTicketForm
        clients={clients ?? []}
        products={products ?? []}
        suggestedNumber={suggestedNumber}
        action={createTicketAction}
      />
    </div>
  );
}
