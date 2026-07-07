"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUserAndProfile } from "@/lib/auth";

const correctionSchema = z.object({
  product_id: z.string().uuid("Produit requis"),
  real_stock_kg: z.coerce.number().min(0),
  notes: z.string().optional(),
});

export async function correctStockAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = correctionSchema.safeParse(raw);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide" };
  }

  const { product_id, real_stock_kg, notes } = parsed.data;
  const supabase = createSupabaseServerClient();
  const { user } = await getCurrentUserAndProfile();

  const { data: level } = await supabase
    .from("stock_levels")
    .select("current_stock_kg")
    .eq("product_id", product_id)
    .maybeSingle();

  const currentStock = level?.current_stock_kg ?? 0;
  const delta = real_stock_kg - currentStock;

  const { error } = await supabase.from("stock_movements").insert({
    product_id,
    movement_type: "correction",
    quantity_kg: delta,
    reference_type: "inventaire",
    notes: notes || `Correction inventaire: ${currentStock} -> ${real_stock_kg} kg`,
    created_by: user?.id ?? null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/stocks");
  revalidatePath("/dashboard");
  return { success: true };
}

const thresholdsSchema = z.object({
  product_id: z.string().uuid("Produit requis"),
  min_stock_kg: z.union([z.coerce.number().min(0), z.literal("")]).optional(),
  max_stock_kg: z.union([z.coerce.number().min(0), z.literal("")]).optional(),
});

export async function setStockThresholdsAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = thresholdsSchema.safeParse(raw);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide" };
  }

  const { product_id, min_stock_kg, max_stock_kg } = parsed.data;
  const supabase = createSupabaseServerClient();

  const { error } = await supabase
    .from("products")
    .update({
      min_stock_kg: min_stock_kg === "" || min_stock_kg === undefined ? null : min_stock_kg,
      max_stock_kg: max_stock_kg === "" || max_stock_kg === undefined ? null : max_stock_kg,
    })
    .eq("id", product_id);

  if (error) return { error: error.message };

  revalidatePath("/stocks");
  revalidatePath("/dashboard");
  return { success: true };
}

const initialStockSchema = z.object({
  product_id: z.string().uuid("Produit requis"),
  initial_stock_kg: z.coerce.number().min(0),
});

export async function setInitialStockAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = initialStockSchema.safeParse(raw);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide" };
  }

  const { product_id, initial_stock_kg } = parsed.data;
  const supabase = createSupabaseServerClient();

  const { data: existing } = await supabase
    .from("stock_levels")
    .select("id")
    .eq("product_id", product_id)
    .maybeSingle();

  if (existing) {
    await supabase
      .from("stock_levels")
      .update({ initial_stock_kg, current_stock_kg: initial_stock_kg })
      .eq("product_id", product_id);
  } else {
    await supabase.from("stock_levels").insert({
      product_id,
      initial_stock_kg,
      current_stock_kg: initial_stock_kg,
    });
  }

  revalidatePath("/stocks");
  revalidatePath("/dashboard");
  return { success: true };
}
