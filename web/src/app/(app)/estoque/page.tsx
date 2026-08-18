import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EstoqueView } from "./estoque-view";
import { NovoEquipamentoDialog } from "./equipamento-dialog";
import { NovoModeloDialog } from "./novo-modelo-dialog";
import type { Equipamento } from "./types";

export default async function EstoquePage() {
  await requireAdmin();
  const supabase = await createClient();

  const [{ data: categorias }, { data: modelos }, { data: equipamentosRaw }] = await Promise.all([
    supabase.from("categorias").select("id, nome").order("nome"),
    supabase
      .from("modelos_equipamento")
      .select("id, nome, categoria_id, valor_dia_padrao, valor_custo_referencia")
      .order("nome"),
    supabase
      .from("equipamentos")
      .select(
        "id, patrimonio, status, valor_custo, valor_dia, vezes_locado, modelo:modelos_equipamento(nome, categoria:categorias(nome))",
      )
      .order("patrimonio"),
  ]);

  type EquipamentoRow = {
    id: string;
    patrimonio: string;
    status: Equipamento["status"];
    valor_custo: number;
    valor_dia: number;
    vezes_locado: number;
    modelo: { nome: string; categoria: { nome: string } | null } | null;
  };

  const equipamentos: Equipamento[] = ((equipamentosRaw ?? []) as unknown as EquipamentoRow[]).map((e) => ({
    id: e.id,
    patrimonio: e.patrimonio,
    status: e.status,
    valor_custo: Number(e.valor_custo),
    valor_dia: Number(e.valor_dia),
    vezes_locado: e.vezes_locado,
    modelo_nome: e.modelo?.nome ?? "—",
    categoria_nome: e.modelo?.categoria?.nome ?? "—",
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold">Estoque</h1>
          <p className="text-sm text-muted-foreground">Controle por unidade / patrimônio individual</p>
        </div>
        <div className="flex gap-2">
          <NovoModeloDialog categorias={categorias ?? []} />
          <NovoEquipamentoDialog modelos={modelos ?? []} />
        </div>
      </div>

      <EstoqueView equipamentos={equipamentos} />
    </div>
  );
}
