"use client";

import { useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useServerAction } from "@/lib/use-server-action";
import { atualizarOrcamento, criarOrcamento } from "./actions";

type Cliente = { id: string; nome: string };
type Modelo = { id: string; nome: string; valor_dia_padrao: number; categoria: { nome: string } | null };

type ItemForm = {
  key: string;
  modelo_id: string;
  quantidade: number;
  dias: number;
  valor_dia_unitario: number;
};

let contador = 0;
function novaChave() {
  contador += 1;
  return `item-${contador}`;
}

function itemVazio(): ItemForm {
  return { key: novaChave(), modelo_id: "", quantidade: 1, dias: 1, valor_dia_unitario: 0 };
}

const fmtMoney = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function ItensEditor({
  modelos,
  itens,
  onChange,
}: {
  modelos: Modelo[];
  itens: ItemForm[];
  onChange: (itens: ItemForm[]) => void;
}) {
  function atualizarItem(key: string, patch: Partial<ItemForm>) {
    onChange(itens.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  function selecionarModelo(key: string, modelo_id: string | null) {
    const modelo = modelos.find((m) => m.id === modelo_id);
    atualizarItem(key, {
      modelo_id: modelo_id ?? "",
      valor_dia_unitario: modelo ? Number(modelo.valor_dia_padrao) : 0,
    });
  }

  function removerItem(key: string) {
    onChange(itens.length > 1 ? itens.filter((item) => item.key !== key) : itens);
  }

  const total = itens.reduce((acc, item) => acc + item.quantidade * item.dias * item.valor_dia_unitario, 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label>Itens</Label>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...itens, itemVazio()])}>
          + Item
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        {itens.map((item, index) => (
          <div key={item.key} className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] items-end gap-2 rounded-md border border-border p-2">
            <div className="flex flex-col gap-1">
              {index === 0 && <Label className="text-xs">Modelo</Label>}
              <Select
                items={modelos.map((modelo) => ({ value: modelo.id, label: modelo.nome }))}
                value={item.modelo_id}
                onValueChange={(v) => selecionarModelo(item.key, v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {modelos.map((modelo) => (
                    <SelectItem key={modelo.id} value={modelo.id}>
                      {modelo.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              {index === 0 && <Label className="text-xs">Qtd.</Label>}
              <Input
                type="number"
                min={1}
                value={item.quantidade}
                onChange={(e) => atualizarItem(item.key, { quantidade: Number(e.target.value) })}
              />
            </div>
            <div className="flex flex-col gap-1">
              {index === 0 && <Label className="text-xs">Dias</Label>}
              <Input
                type="number"
                min={1}
                value={item.dias}
                onChange={(e) => atualizarItem(item.key, { dias: Number(e.target.value) })}
              />
            </div>
            <div className="flex flex-col gap-1">
              {index === 0 && <Label className="text-xs">Valor/dia</Label>}
              <Input
                type="number"
                min={0}
                step="0.01"
                value={item.valor_dia_unitario}
                onChange={(e) => atualizarItem(item.key, { valor_dia_unitario: Number(e.target.value) })}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={itens.length === 1}
              onClick={() => removerItem(item.key)}
            >
              Remover
            </Button>
          </div>
        ))}
      </div>

      <p className="text-right text-sm text-muted-foreground">
        Subtotal dos itens: <span className="font-mono text-foreground">{fmtMoney(total)}</span>
      </p>
    </div>
  );
}

function CabecalhoFields({
  idPrefix,
  clientes,
  defaults,
}: {
  idPrefix: string;
  clientes: Cliente[];
  defaults?: {
    cliente_id: string;
    data_retirada: string;
    data_devolucao_prevista: string;
    desconto: number;
    valor_frete: number;
    observacoes: string;
  };
}) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${idPrefix}-cliente_id`}>Cliente</Label>
        <Select
          items={clientes.map((cliente) => ({ value: cliente.id, label: cliente.nome }))}
          name="cliente_id"
          defaultValue={defaults?.cliente_id ?? ""}
        >
          <SelectTrigger id={`${idPrefix}-cliente_id`} className="w-full">
            <SelectValue placeholder="Selecione" />
          </SelectTrigger>
          <SelectContent>
            {clientes.map((cliente) => (
              <SelectItem key={cliente.id} value={cliente.id}>
                {cliente.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${idPrefix}-data_retirada`}>Retirada</Label>
          <Input
            id={`${idPrefix}-data_retirada`}
            name="data_retirada"
            type="date"
            defaultValue={defaults?.data_retirada}
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${idPrefix}-data_devolucao_prevista`}>Devolução prevista</Label>
          <Input
            id={`${idPrefix}-data_devolucao_prevista`}
            name="data_devolucao_prevista"
            type="date"
            defaultValue={defaults?.data_devolucao_prevista}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${idPrefix}-desconto`}>Desconto</Label>
          <Input
            id={`${idPrefix}-desconto`}
            name="desconto"
            type="number"
            min={0}
            step="0.01"
            defaultValue={defaults?.desconto ?? 0}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${idPrefix}-valor_frete`}>Frete</Label>
          <Input
            id={`${idPrefix}-valor_frete`}
            name="valor_frete"
            type="number"
            min={0}
            step="0.01"
            defaultValue={defaults?.valor_frete ?? 0}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${idPrefix}-observacoes`}>Observações</Label>
        <Textarea
          id={`${idPrefix}-observacoes`}
          name="observacoes"
          placeholder="Observações do cliente ou da operação"
          defaultValue={defaults?.observacoes}
        />
      </div>
    </>
  );
}

export function NovoOrcamentoDialog({ clientes, modelos }: { clientes: Cliente[]; modelos: Modelo[] }) {
  const idPrefix = useId();
  const [open, setOpen] = useState(false);
  const [itens, setItens] = useState<ItemForm[]>(() => [itemVazio()]);
  const { pending, onSubmit } = useServerAction(criarOrcamento, () => {
    toast.success("Orçamento criado.");
    setItens([itemVazio()]);
    setOpen(false);
  });

  const itensJson = useMemo(
    () => JSON.stringify(itens.map((item) => ({ modelo_id: item.modelo_id, quantidade: item.quantidade, dias: item.dias, valor_dia_unitario: item.valor_dia_unitario }))),
    [itens],
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>+ Novo orçamento</DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo orçamento</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <CabecalhoFields idPrefix={idPrefix} clientes={clientes} />
          <input type="hidden" name="itens" value={itensJson} />
          <ItensEditor modelos={modelos} itens={itens} onChange={setItens} />
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Salvando…" : "Salvar orçamento"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export type OrcamentoParaEditar = {
  id: string;
  numero: string;
  cliente_id: string;
  data_retirada: string;
  data_devolucao_prevista: string;
  desconto: number;
  valor_frete: number;
  observacoes: string;
  itens: { modelo_id: string; quantidade: number; dias: number; valor_dia_unitario: number }[];
};

export function EditarOrcamentoDialog({
  orcamento,
  clientes,
  modelos,
}: {
  orcamento: OrcamentoParaEditar;
  clientes: Cliente[];
  modelos: Modelo[];
}) {
  const idPrefix = useId();
  const [open, setOpen] = useState(false);
  const [itens, setItens] = useState<ItemForm[]>(() =>
    orcamento.itens.length > 0
      ? orcamento.itens.map((item) => ({ key: novaChave(), ...item }))
      : [itemVazio()],
  );
  const { pending, onSubmit } = useServerAction(atualizarOrcamento, () => {
    toast.success(`${orcamento.numero} atualizado.`);
    setOpen(false);
  });

  const itensJson = useMemo(
    () => JSON.stringify(itens.map((item) => ({ modelo_id: item.modelo_id, quantidade: item.quantidade, dias: item.dias, valor_dia_unitario: item.valor_dia_unitario }))),
    [itens],
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>Editar</DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar {orcamento.numero}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <input type="hidden" name="id" value={orcamento.id} />
          <CabecalhoFields
            idPrefix={idPrefix}
            clientes={clientes}
            defaults={{
              cliente_id: orcamento.cliente_id,
              data_retirada: orcamento.data_retirada,
              data_devolucao_prevista: orcamento.data_devolucao_prevista,
              desconto: orcamento.desconto,
              valor_frete: orcamento.valor_frete,
              observacoes: orcamento.observacoes,
            }}
          />
          <input type="hidden" name="itens" value={itensJson} />
          <ItensEditor modelos={modelos} itens={itens} onChange={setItens} />
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Salvando…" : "Salvar alterações"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
