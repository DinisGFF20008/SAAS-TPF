"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUserAndProfile } from "@/lib/auth";
import type { StockMovementType, TicketOperation } from "@/lib/types";

const ticketSchema = z.object({
  ticket_number: z.string().min(1, "Numero de bon requis"),
  ticket_date: z.string().min(1),
  ticket_time: z.string().min(1),
  client_id: z.string().uuid().optional().or(z.literal("")),
  carrier: z.string().optional(),
  plate: z.string().min(1, "Immatriculation requise"),
  truck_type: z.enum(["TPF", "Exterieur"]),
  product_id: z.string().uuid("Produit requis"),
  operation: z.enum(["Entree", "Sortie", "Decharge", "Production"]),
  gross_weight_kg: z.coerce.number().min(0),
  tare_weight_kg: z.coerce.number().min(0),
  net_weight_kg: z.union([z.coerce.number().min(0), z.literal("")]).optional(),
  price_per_ton: z.union([z.coerce.number().min(0), z.literal("")]).optional(),
  operator: z.string().optional(),
  observations: z.string().optional(),
});

const OPERATION_TO_MOVEMENT: Record<TicketOperation, StockMovementType> = {
  Entree: "entree",
  Decharge: "entree",
  Production: "production",
  Sortie: "sortie",
};

export async function createTicketAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = ticketSchema.safeParse(raw);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide" };
  }

  const data = parsed.data;
  const supabase = createSupabaseServerClient();
  const { user } = await getCurrentUserAndProfile();

  const netWeight =
    data.net_weight_kg === "" || data.net_weight_kg === undefined
      ? Math.max(data.gross_weight_kg - data.tare_weight_kg, 0)
      : data.net_weight_kg;

  const { data: ticket, error } = await supabase
    .from("weighbridge_tickets")
    .insert({
      ticket_number: data.ticket_number,
      ticket_date: data.ticket_date,
      ticket_time: data.ticket_time,
      client_id: data.client_id || null,
      carrier: data.carrier || null,
      plate: data.plate,
      truck_type: data.truck_type,
      product_id: data.product_id,
      operation: data.operation,
      gross_weight_kg: data.gross_weight_kg,
      tare_weight_kg: data.tare_weight_kg,
      net_weight_kg: netWeight,
      price_per_ton: data.price_per_ton === "" ? null : data.price_per_ton,
      operator: data.operator || null,
      observations: data.observations || null,
      source: "manuel",
      created_by: user?.id ?? null,
    })
    .select("id, product_id, operation, net_weight_kg")
    .single();

  if (error || !ticket) {
    return { error: error?.message ?? "Erreur lors de la creation du bon." };
  }

  const movementType = OPERATION_TO_MOVEMENT[ticket.operation as TicketOperation];
  const signedQuantity =
    movementType === "sortie" ? -ticket.net_weight_kg : ticket.net_weight_kg;

  await supabase.from("stock_movements").insert({
    product_id: ticket.product_id,
    movement_type: movementType,
    quantity_kg: signedQuantity,
    reference_type: "ticket",
    reference_id: ticket.id,
    created_by: user?.id ?? null,
  });

  revalidatePath("/tickets");
  revalidatePath("/dashboard");
  revalidatePath("/stocks");
  redirect("/tickets");
}

export async function updateTicketAction(ticketId: string, formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = ticketSchema.safeParse(raw);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide" };
  }

  const data = parsed.data;
  const supabase = createSupabaseServerClient();

  const netWeight =
    data.net_weight_kg === "" || data.net_weight_kg === undefined
      ? Math.max(data.gross_weight_kg - data.tare_weight_kg, 0)
      : data.net_weight_kg;

  const { data: ticket, error } = await supabase
    .from("weighbridge_tickets")
    .update({
      ticket_number: data.ticket_number,
      ticket_date: data.ticket_date,
      ticket_time: data.ticket_time,
      client_id: data.client_id || null,
      carrier: data.carrier || null,
      plate: data.plate,
      truck_type: data.truck_type,
      product_id: data.product_id,
      operation: data.operation,
      gross_weight_kg: data.gross_weight_kg,
      tare_weight_kg: data.tare_weight_kg,
      net_weight_kg: netWeight,
      price_per_ton: data.price_per_ton === "" ? null : data.price_per_ton,
      operator: data.operator || null,
      observations: data.observations || null,
    })
    .eq("id", ticketId)
    .select("id, product_id, operation, net_weight_kg")
    .single();

  if (error || !ticket) {
    return { error: error?.message ?? "Erreur lors de la modification du bon." };
  }

  const movementType = OPERATION_TO_MOVEMENT[ticket.operation as TicketOperation];
  const signedQuantity =
    movementType === "sortie" ? -ticket.net_weight_kg : ticket.net_weight_kg;

  const { data: existingMovement } = await supabase
    .from("stock_movements")
    .select("id")
    .match({ reference_type: "ticket", reference_id: ticket.id })
    .maybeSingle();

  if (existingMovement) {
    await supabase
      .from("stock_movements")
      .update({
        product_id: ticket.product_id,
        movement_type: movementType,
        quantity_kg: signedQuantity,
      })
      .eq("id", existingMovement.id);
  } else {
    await supabase.from("stock_movements").insert({
      product_id: ticket.product_id,
      movement_type: movementType,
      quantity_kg: signedQuantity,
      reference_type: "ticket",
      reference_id: ticket.id,
    });
  }

  revalidatePath("/tickets");
  revalidatePath("/dashboard");
  revalidatePath("/stocks");
  redirect("/tickets");
}

export async function deleteTicketAction(formData: FormData) {
  const id = formData.get("id") as string;
  const supabase = createSupabaseServerClient();

  await supabase.from("stock_movements").delete().match({ reference_type: "ticket", reference_id: id });
  await supabase.from("weighbridge_tickets").delete().eq("id", id);

  revalidatePath("/tickets");
  revalidatePath("/dashboard");
  revalidatePath("/stocks");
}
