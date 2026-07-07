"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const truckSchema = z.object({
  plate: z.string().min(1, "Immatriculation requise"),
  type: z.enum(["TPF", "Exterieur"]),
  carrier_name: z.string().optional(),
  driver_name: z.string().optional(),
  capacity_kg: z.union([z.coerce.number().min(0), z.literal("")]).optional(),
  notes: z.string().optional(),
});

export async function createTruckAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = truckSchema.safeParse(raw);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide" };
  }

  const data = parsed.data;
  const supabase = createSupabaseServerClient();

  const { error } = await supabase.from("trucks").insert({
    plate: data.plate,
    type: data.type,
    carrier_name: data.carrier_name || null,
    driver_name: data.driver_name || null,
    capacity_kg: data.capacity_kg === "" ? null : data.capacity_kg,
    notes: data.notes || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/trucks");
  return { success: true };
}

export async function toggleTruckActiveAction(formData: FormData) {
  const id = formData.get("id") as string;
  const isActive = formData.get("is_active") === "true";
  const supabase = createSupabaseServerClient();

  await supabase.from("trucks").update({ is_active: !isActive }).eq("id", id);
  revalidatePath("/trucks");
}
