"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { error: string | null };

export async function criarCliente(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();

  const nome = String(formData.get("nome") ?? "").trim();
  const tipo_pessoa = String(formData.get("tipo_pessoa") ?? "") || null;
  const documento = String(formData.get("documento") ?? "").trim() || null;
  const telefone = String(formData.get("telefone") ?? "").trim() || null;
  const email = String(formData.get("email") ?? "").trim() || null;
  const contato_nome = String(formData.get("contato_nome") ?? "").trim() || null;
  const endereco = String(formData.get("endereco") ?? "").trim() || null;

  if (!nome) return { error: "Informe o nome do cliente." };

  const { error } = await supabase
    .from("clientes")
    .insert({ nome, tipo_pessoa, documento, telefone, email, contato_nome, endereco });

  if (error) return { error: error.message };

  revalidatePath("/clientes");
  return { error: null };
}
