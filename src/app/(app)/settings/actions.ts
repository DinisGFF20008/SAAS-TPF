"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const roleSchema = z.object({
  user_id: z.string().uuid(),
  role: z.enum(["admin", "responsable_site", "operateur_bascule", "lecture_seule"]),
});

export async function updateUserRoleAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = roleSchema.safeParse(raw);
  if (!parsed.success) return { error: "Donnees invalides" };

  const supabase = createSupabaseServerClient();
  const { error } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role })
    .eq("id", parsed.data.user_id);

  if (error) return { error: error.message };

  revalidatePath("/settings");
  return { success: true };
}

const productSchema = z.object({
  name: z.string().min(1, "Nom requis"),
  unit: z.string().min(1),
  price_per_ton: z.union([z.coerce.number().min(0), z.literal("")]).optional(),
});

export async function createProductAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide" };

  const supabase = createSupabaseServerClient();
  const { error } = await supabase.from("products").insert({
    name: parsed.data.name,
    unit: parsed.data.unit,
    price_per_ton: parsed.data.price_per_ton === "" ? null : parsed.data.price_per_ton,
  });

  if (error) return { error: error.message };

  revalidatePath("/settings");
  return { success: true };
}

export async function toggleProductActiveAction(formData: FormData) {
  const id = formData.get("id") as string;
  const isActive = formData.get("is_active") === "true";
  const supabase = createSupabaseServerClient();
  await supabase.from("products").update({ is_active: !isActive }).eq("id", id);
  revalidatePath("/settings");
}

const priceSchema = z.object({
  id: z.string().uuid(),
  price_per_ton: z.coerce.number().min(0),
});

export async function updateProductPriceAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = priceSchema.safeParse(raw);
  if (!parsed.success) return { error: "Prix invalide" };

  const supabase = createSupabaseServerClient();
  await supabase
    .from("products")
    .update({ price_per_ton: parsed.data.price_per_ton })
    .eq("id", parsed.data.id);

  revalidatePath("/settings");
  return { success: true };
}
