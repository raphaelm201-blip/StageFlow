"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { STATUS_EQUIPAMENTO, type StatusEquipamento } from "./status";

export type ActionState = { error: string | null };

export async function criarModelo(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();

  const categoria_id = String(formData.get("categoria_id") ?? "").trim();
  const nome = String(formData.get("nome") ?? "").trim();
  const valor_dia_padrao = Number(formData.get("valor_dia_padrao") ?? 0);
  const valor_custo_referencia = Number(formData.get("valor_custo_referencia") ?? 0);

  if (!categoria_id || !nome) {
    return { error: "Categoria e nome do modelo são obrigatórios." };
  }

  const { error } = await supabase
    .from("modelos_equipamento")
    .insert({ categoria_id, nome, valor_dia_padrao, valor_custo_referencia });

  if (error) return { error: error.message };

  revalidatePath("/estoque");
  return { error: null };
}

// RN-02 da POC: patrimônio = 3 primeiras letras da categoria + sufixo
// sequencial. Aqui o sufixo vem da contagem atual de equipamentos — é
// "melhor esforço", não uma garantia de unicidade sob concorrência real;
// a constraint UNIQUE em equipamentos.patrimonio rejeita colisão com erro
// claro em vez de duplicar silenciosamente.
export async function criarEquipamento(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();

  const modelo_id = String(formData.get("modelo_id") ?? "").trim();
  let patrimonio = String(formData.get("patrimonio") ?? "").trim();
  const valor_custo = Number(formData.get("valor_custo") ?? 0);
  const valor_dia = Number(formData.get("valor_dia") ?? 0);

  if (!modelo_id) return { error: "Selecione um modelo." };

  if (!patrimonio) {
    const { data: modelo } = await supabase
      .from("modelos_equipamento")
      .select("categoria:categorias(nome)")
      .eq("id", modelo_id)
      .single();
    const categoria = modelo?.categoria as { nome: string } | { nome: string }[] | null;
    const categoriaNome = Array.isArray(categoria) ? categoria[0]?.nome : categoria?.nome;
    const { count } = await supabase.from("equipamentos").select("*", { count: "exact", head: true });
    const prefixo = (categoriaNome ?? "EQP").slice(0, 3).toUpperCase();
    patrimonio = `${prefixo}-${String((count ?? 0) + 1).padStart(3, "0")}`;
  }

  const { error } = await supabase
    .from("equipamentos")
    .insert({ modelo_id, patrimonio, valor_custo, valor_dia, status: "disponivel" });

  if (error) return { error: error.message };

  revalidatePath("/estoque");
  return { error: null };
}

export async function atualizarEquipamento(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "");
  const patrimonio = String(formData.get("patrimonio") ?? "").trim();
  const valor_custo = Number(formData.get("valor_custo") ?? 0);
  const valor_dia = Number(formData.get("valor_dia") ?? 0);
  const status = String(formData.get("status") ?? "") as StatusEquipamento;

  if (!id || !patrimonio) return { error: "Patrimônio é obrigatório." };
  if (!STATUS_EQUIPAMENTO.includes(status)) return { error: "Status inválido." };

  const { error } = await supabase
    .from("equipamentos")
    .update({ patrimonio, valor_custo, valor_dia, status })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/estoque");
  return { error: null };
}
