"use client";

import { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useServerAction } from "@/lib/use-server-action";
import { atualizarEquipamento, criarEquipamento } from "./actions";
import { STATUS_EQUIPAMENTO, STATUS_EQUIPAMENTO_LABEL } from "./status";
import type { Equipamento, Modelo } from "./types";

export function NovoEquipamentoDialog({ modelos }: { modelos: Modelo[] }) {
  const [open, setOpen] = useState(false);
  const { pending, onSubmit } = useServerAction(criarEquipamento, () => {
    toast.success("Unidade adicionada ao estoque.");
    setOpen(false);
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>+ Nova unidade</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova unidade de equipamento</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="modelo_id">Modelo</Label>
            <Select name="modelo_id" required>
              <SelectTrigger id="modelo_id" className="w-full">
                <SelectValue placeholder="Selecione um modelo já cadastrado" />
              </SelectTrigger>
              <SelectContent>
                {modelos.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {modelos.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Nenhum modelo cadastrado ainda — crie um com &quot;+ Novo modelo&quot; primeiro.
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="patrimonio">Código de patrimônio</Label>
            <Input id="patrimonio" name="patrimonio" placeholder="Gerado automaticamente se vazio" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="valor_custo">Valor de custo (R$)</Label>
              <Input id="valor_custo" name="valor_custo" type="number" step="0.01" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="valor_dia">Valor locação/dia (R$)</Label>
              <Input id="valor_dia" name="valor_dia" type="number" step="0.01" />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending || modelos.length === 0}>
              {pending ? "Salvando…" : "Adicionar ao estoque"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EditarEquipamentoDialog({ equipamento }: { equipamento: Equipamento }) {
  const [open, setOpen] = useState(false);
  const { pending, onSubmit } = useServerAction(atualizarEquipamento, () => {
    toast.success(`${equipamento.patrimonio} atualizado.`);
    setOpen(false);
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>Editar</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar {equipamento.patrimonio}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <input type="hidden" name="id" value={equipamento.id} />
          <div className="flex flex-col gap-2">
            <Label htmlFor={`patrimonio-${equipamento.id}`}>Código de patrimônio</Label>
            <Input
              id={`patrimonio-${equipamento.id}`}
              name="patrimonio"
              defaultValue={equipamento.patrimonio}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor={`valor_custo-${equipamento.id}`}>Valor de custo (R$)</Label>
              <Input
                id={`valor_custo-${equipamento.id}`}
                name="valor_custo"
                type="number"
                step="0.01"
                defaultValue={equipamento.valor_custo}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`valor_dia-${equipamento.id}`}>Valor locação/dia (R$)</Label>
              <Input
                id={`valor_dia-${equipamento.id}`}
                name="valor_dia"
                type="number"
                step="0.01"
                defaultValue={equipamento.valor_dia}
              />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`status-${equipamento.id}`}>Status</Label>
            <Select name="status" defaultValue={equipamento.status} required>
              <SelectTrigger id={`status-${equipamento.id}`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_EQUIPAMENTO.map((s) => (
                  <SelectItem key={s} value={s}>
                    {STATUS_EQUIPAMENTO_LABEL[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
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
