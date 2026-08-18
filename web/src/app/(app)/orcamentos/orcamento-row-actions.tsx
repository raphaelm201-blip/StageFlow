"use client";

import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useServerAction } from "@/lib/use-server-action";
import { aprovarOrcamento, cancelarOrcamento } from "./actions";
import { EditarOrcamentoDialog, type OrcamentoParaEditar } from "./orcamento-dialog";

type Cliente = { id: string; nome: string };
type Modelo = { id: string; nome: string; valor_dia_padrao: number; categoria: { nome: string } | null };

export function OrcamentoRowActions({
  orcamento,
  clientes,
  modelos,
}: {
  orcamento: OrcamentoParaEditar & { status: string };
  clientes: Cliente[];
  modelos: Modelo[];
}) {
  const cancelar = useServerAction(cancelarOrcamento, () => {
    toast.success(`${orcamento.numero} cancelado.`);
  });
  const aprovar = useServerAction(aprovarOrcamento, () => {
    toast.success(`${orcamento.numero} aprovado — pedido gerado.`);
  });

  if (orcamento.status !== "rascunho") {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  function confirmarEEnviar(mensagem: string, onSubmit: (event: FormEvent<HTMLFormElement>) => void) {
    return (event: FormEvent<HTMLFormElement>) => {
      if (!window.confirm(mensagem)) {
        event.preventDefault();
        return;
      }
      onSubmit(event);
    };
  }

  return (
    <div className="flex justify-end gap-2">
      <EditarOrcamentoDialog orcamento={orcamento} clientes={clientes} modelos={modelos} />

      <form
        onSubmit={confirmarEEnviar(`Cancelar o orçamento ${orcamento.numero}?`, cancelar.onSubmit)}
      >
        <input type="hidden" name="id" value={orcamento.id} />
        <Button type="submit" variant="ghost" size="sm" disabled={cancelar.pending}>
          {cancelar.pending ? "Cancelando…" : "Cancelar"}
        </Button>
      </form>

      <form
        onSubmit={confirmarEEnviar(
          `Aprovar o orçamento ${orcamento.numero}? Isso gera o pedido, reserva as unidades em estoque e cria a conta a receber. Não pode ser desfeito.`,
          aprovar.onSubmit,
        )}
      >
        <input type="hidden" name="id" value={orcamento.id} />
        <Button type="submit" size="sm" disabled={aprovar.pending}>
          {aprovar.pending ? "Aprovando…" : "Aprovar"}
        </Button>
      </form>
    </div>
  );
}
