"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const clientSchema = z.object({
  name: z.string().min(1, "Nom requis"),
  contact_name: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().optional(),
  notes: z.string().optional(),
});

export async function createClientAction(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = clientSchema.safeParse(raw);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide" };
  }

  const data = parsed.data;
  const supabase = createSupabaseServerClient();

  const { error } = await supabase.from("clients").insert({
    name: data.name,
    contact_name: data.contact_name || null,
    phone: data.phone || null,
    email: data.email || null,
    address: data.address || null,
    notes: data.notes || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/clients");
  return { success: true };
}

export async function toggleClientActiveAction(formData: FormData) {
  const id = formData.get("id") as string;
  const isActive = formData.get("is_active") === "true";
  const supabase = createSupabaseServerClient();

  await supabase.from("clients").update({ is_active: !isActive }).eq("id", id);
  revalidatePath("/clients");
}
