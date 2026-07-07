"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUserAndProfile } from "@/lib/auth";

const productionSchema = z.object({
  production_date: z.string().min(1),
  machine: z.enum(["Concasseur", "Cribleur", "Autre"]),
  start_time: z.string().min(1),
  end_time: z.string().min(1),
  product_id: z.string().uuid("Produit requis"),
  tonnage_declared_kg: z.coerce.number().min(0),
  stops_count: z.union([z.coerce.number().int().min(0), z.literal("")]).optional(),
  downtime_minutes: z.union([z.coerce.number().min(0), z.literal("")]).optional(),
  downtime_cause: z.string().optional(),
  operator: z.string().optional(),
  observation: z.enum(["Normal", "Panne", "Arret", "Bourrage", "Entretien", "Manque_matiere"]),
  notes: z.string().optional(),
});

export async function createProductionLogAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = productionSchema.safeParse(raw);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide" };
  }

  const data = parsed.data;
  const supabase = createSupabaseServerClient();
  const { user } = await getCurrentUserAndProfile();

  const { data: log, error } = await supabase
    .from("production_logs")
    .insert({
      production_date: data.production_date,
      machine: data.machine,
      start_time: data.start_time,
      end_time: data.end_time,
      product_id: data.product_id,
      tonnage_declared_kg: data.tonnage_declared_kg,
      stops_count: data.stops_count === "" || data.stops_count === undefined ? 0 : data.stops_count,
      downtime_minutes: data.downtime_minutes === "" || data.downtime_minutes === undefined ? 0 : data.downtime_minutes,
      downtime_cause: data.downtime_cause || null,
      operator: data.operator || null,
      observation: data.observation,
      notes: data.notes || null,
      created_by: user?.id ?? null,
    })
    .select("id, product_id")
    .single();

  if (error || !log) {
    return { error: error?.message ?? "Erreur lors de la creation." };
  }

  await supabase.from("stock_movements").insert({
    product_id: log.product_id,
    movement_type: "production",
    quantity_kg: data.tonnage_declared_kg,
    reference_type: "production_log",
    reference_id: log.id,
    created_by: user?.id ?? null,
  });

  revalidatePath("/production");
  revalidatePath("/dashboard");
  revalidatePath("/stocks");
  return { success: true };
}

export async function deleteProductionLogAction(formData: FormData) {
  const id = formData.get("id") as string;
  const supabase = createSupabaseServerClient();

  await supabase.from("stock_movements").delete().match({ reference_type: "production_log", reference_id: id });
  await supabase.from("production_logs").delete().eq("id", id);

  revalidatePath("/production");
  revalidatePath("/dashboard");
  revalidatePath("/stocks");
}
