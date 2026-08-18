import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { OrcamentosView } from "./orcamentos-view";
import { NovoOrcamentoDialog } from "./orcamento-dialog";

export default async function OrcamentosPage() {
  await requireAdmin();
  const supabase = await createClient();

  const [{ data: clientes }, { data: modelos }, { data: orcamentosRaw }] = await Promise.all([
    supabase.from("clientes").select("id, nome").order("nome"),
    supabase
      .from("modelos_equipamento")
      .select("id, nome, valor_dia_padrao, categoria:categorias(nome)")
      .order("nome"),
    supabase
      .from("orcamentos")
      .select(
        "id, numero, status, cliente_id, data_retirada, data_devolucao_prevista, valor_frete, desconto, observacoes, cliente:clientes(nome), itens:orcamento_itens(modelo_id, quantidade, valor_dia_unitario, dias, subtotal, modelo:modelos_equipamento(nome))",
      )
      .order("criado_em", { ascending: false }),
  ]);

  // O join `foo:tabela(nome)` é sempre 1:1 aqui (FK not-null), mas o
  // postgrest-js sem tipos gerados não sabe disso e infere array — mesmo
  // padrão defensivo usado em estoque/actions.ts.
  function nomeRelacao(relacao: unknown): string {
    const valor = relacao as { nome: string } | { nome: string }[] | null;
    return (Array.isArray(valor) ? valor[0]?.nome : valor?.nome) ?? "—";
  }

  const orcamentos = (orcamentosRaw ?? []).map((orcamento) => ({
    id: orcamento.id,
    numero: orcamento.numero,
    status: orcamento.status,
    cliente_id: orcamento.cliente_id,
    data_retirada: orcamento.data_retirada,
    data_devolucao_prevista: orcamento.data_devolucao_prevista,
    valor_frete: Number(orcamento.valor_frete ?? 0),
    desconto: Number(orcamento.desconto ?? 0),
    observacoes: orcamento.observacoes ?? "",
    cliente_nome: nomeRelacao(orcamento.cliente),
    itens: (orcamento.itens ?? []).map((item) => ({
      modelo_id: item.modelo_id,
      quantidade: Number(item.quantidade ?? 0),
      dias: Number(item.dias ?? 1),
      valor_dia_unitario: Number(item.valor_dia_unitario ?? 0),
      subtotal: Number(item.subtotal ?? 0),
      modelo_nome: nomeRelacao(item.modelo),
    })),
  }));

  const modelosNormalizados = (modelos ?? []).map((modelo) => ({
    id: modelo.id,
    nome: modelo.nome,
    valor_dia_padrao: modelo.valor_dia_padrao,
    categoria: { nome: nomeRelacao(modelo.categoria) },
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold">Orçamentos</h1>
          <p className="text-sm text-muted-foreground">Aprovação e geração do pedido</p>
        </div>
        <NovoOrcamentoDialog clientes={clientes ?? []} modelos={modelosNormalizados} />
      </div>

      <OrcamentosView orcamentos={orcamentos} clientes={clientes ?? []} modelos={modelosNormalizados} />
    </div>
  );
}
