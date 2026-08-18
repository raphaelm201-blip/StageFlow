"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export type ActionState = { error: string | null };

type ItemInput = {
  modelo_id: string;
  quantidade: number;
  dias: number;
  valor_dia_unitario: number;
};

function parseItens(raw: string): ItemInput[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length === 0) return null;

  return parsed.map((item) => ({
    modelo_id: String((item as Record<string, unknown>)?.modelo_id ?? "").trim(),
    quantidade: Number((item as Record<string, unknown>)?.quantidade ?? 0),
    dias: Number((item as Record<string, unknown>)?.dias ?? 1),
    valor_dia_unitario: Number((item as Record<string, unknown>)?.valor_dia_unitario ?? 0),
  }));
}

// RN-08 (agora por FK): item guarda o modelo, não um texto livre. Se o
// formulário não trouxer valor/dia preenchido, cai para o valor padrão do
// modelo — mesmo comportamento de fallback que a criação de um item único já
// tinha antes desta função existir.
async function resolverItens(
  supabase: SupabaseClient,
  itens: ItemInput[],
): Promise<{ error: string } | { itens: ItemInput[] }> {
  for (const item of itens) {
    if (!item.modelo_id) return { error: "Selecione um modelo em todos os itens." };
    if (!Number.isFinite(item.quantidade) || item.quantidade <= 0) {
      return { error: "Informe uma quantidade maior que zero em todos os itens." };
    }
    if (!Number.isFinite(item.dias) || item.dias <= 0) {
      return { error: "Informe a quantidade de dias válida em todos os itens." };
    }
  }

  const idsSemValor = [...new Set(itens.filter((i) => !(i.valor_dia_unitario > 0)).map((i) => i.modelo_id))];
  const defaults = new Map<string, number>();
  if (idsSemValor.length > 0) {
    const { data } = await supabase
      .from("modelos_equipamento")
      .select("id, valor_dia_padrao")
      .in("id", idsSemValor);
    for (const modelo of data ?? []) {
      defaults.set(modelo.id, Number(modelo.valor_dia_padrao ?? 0));
    }
  }

  const resolvidos = itens.map((item) => ({
    ...item,
    valor_dia_unitario: item.valor_dia_unitario > 0 ? item.valor_dia_unitario : (defaults.get(item.modelo_id) ?? 0),
  }));

  if (resolvidos.some((i) => i.valor_dia_unitario <= 0)) {
    return { error: "Informe o valor do aluguel por dia em todos os itens." };
  }

  return { itens: resolvidos };
}

function lerCabecalho(formData: FormData) {
  return {
    cliente_id: String(formData.get("cliente_id") ?? "").trim(),
    data_retirada: String(formData.get("data_retirada") ?? "").trim(),
    data_devolucao_prevista: String(formData.get("data_devolucao_prevista") ?? "").trim(),
    desconto: Number(formData.get("desconto") ?? 0),
    valor_frete: Number(formData.get("valor_frete") ?? 0),
    observacoes: String(formData.get("observacoes") ?? "").trim(),
  };
}

function validarCabecalho(cabecalho: ReturnType<typeof lerCabecalho>): string | null {
  if (!cabecalho.cliente_id) return "Selecione um cliente.";
  if (!cabecalho.data_retirada || !cabecalho.data_devolucao_prevista) {
    return "Informe a data de retirada e a data de devolução prevista.";
  }
  if (cabecalho.data_devolucao_prevista < cabecalho.data_retirada) {
    return "A data de devolução prevista não pode ser antes da retirada.";
  }
  return null;
}

export async function criarOrcamento(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();

  const cabecalho = lerCabecalho(formData);
  const erroCabecalho = validarCabecalho(cabecalho);
  if (erroCabecalho) return { error: erroCabecalho };

  const itens = parseItens(String(formData.get("itens") ?? "[]"));
  if (!itens) return { error: "Adicione ao menos um item ao orçamento." };

  const resultado = await resolverItens(supabase, itens);
  if ("error" in resultado) return resultado;

  const { data: orcamento, error: orcamentoError } = await supabase
    .from("orcamentos")
    .insert({ ...cabecalho, status: "rascunho" })
    .select("id")
    .single();

  if (orcamentoError || !orcamento) {
    return { error: orcamentoError?.message ?? "Não foi possível criar o orçamento." };
  }

  const { error: itensError } = await supabase
    .from("orcamento_itens")
    .insert(resultado.itens.map((item) => ({ orcamento_id: orcamento.id, ...item })));

  if (itensError) return { error: itensError.message };

  revalidatePath("/orcamentos");
  return { error: null };
}

export async function atualizarOrcamento(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Orçamento inválido." };

  const { data: existente } = await supabase.from("orcamentos").select("status").eq("id", id).single();
  if (!existente) return { error: "Orçamento não encontrado." };
  if (existente.status !== "rascunho") return { error: "Somente orçamentos em rascunho podem ser editados." };

  const cabecalho = lerCabecalho(formData);
  const erroCabecalho = validarCabecalho(cabecalho);
  if (erroCabecalho) return { error: erroCabecalho };

  const itens = parseItens(String(formData.get("itens") ?? "[]"));
  if (!itens) return { error: "Adicione ao menos um item ao orçamento." };

  const resultado = await resolverItens(supabase, itens);
  if ("error" in resultado) return resultado;

  const { error: updateError } = await supabase.from("orcamentos").update(cabecalho).eq("id", id);
  if (updateError) return { error: updateError.message };

  const { error: deleteError } = await supabase.from("orcamento_itens").delete().eq("orcamento_id", id);
  if (deleteError) return { error: deleteError.message };

  const { error: insertError } = await supabase
    .from("orcamento_itens")
    .insert(resultado.itens.map((item) => ({ orcamento_id: id, ...item })));

  if (insertError) return { error: insertError.message };

  revalidatePath("/orcamentos");
  return { error: null };
}

// RN-10 corrigido: na POC o status Cancelado existia mas era inalcançável.
// Aqui, só é permitido cancelar enquanto o orçamento estiver em rascunho —
// depois de aprovado, o caminho de desfazer é outro (estorno de pedido).
export async function cancelarOrcamento(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Orçamento inválido." };

  const { data: existente } = await supabase.from("orcamentos").select("status").eq("id", id).single();
  if (!existente) return { error: "Orçamento não encontrado." };
  if (existente.status !== "rascunho") return { error: "Somente orçamentos em rascunho podem ser cancelados." };

  const { error } = await supabase.from("orcamentos").update({ status: "cancelado" }).eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/orcamentos");
  return { error: null };
}

// RN-11 a RN-14: a transação de aprovação inteira vive em `aprovar_orcamento`
// (supabase/migrations/0002_aprovar_orcamento.sql), não aqui — evita a
// condição de corrida de fazer várias idas ao banco a partir do Node para
// uma operação que precisa ser atômica.
export async function aprovarOrcamento(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Orçamento inválido." };

  const { error } = await supabase.rpc("aprovar_orcamento", { p_orcamento_id: id });
  if (error) return { error: error.message };

  revalidatePath("/orcamentos");
  revalidatePath("/pedidos");
  revalidatePath("/estoque");
  return { error: null };
}
