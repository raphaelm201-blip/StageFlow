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
import { criarModelo } from "./actions";
import type { Categoria } from "./types";

export function NovoModeloDialog({ categorias }: { categorias: Categoria[] }) {
  const [open, setOpen] = useState(false);
  const { pending, onSubmit } = useServerAction(criarModelo, () => {
    toast.success("Modelo criado.");
    setOpen(false);
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" />}>+ Novo modelo</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo modelo de equipamento</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="categoria_id">Categoria</Label>
              <Select name="categoria_id" required>
                <SelectTrigger id="categoria_id">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {categorias.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="nome">Nome do modelo</Label>
              <Input id="nome" name="nome" placeholder='Ex: Caixa Ativa JBL 15"' required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="valor_custo_referencia">Custo de referência (R$)</Label>
              <Input id="valor_custo_referencia" name="valor_custo_referencia" type="number" step="0.01" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="valor_dia_padrao">Valor locação/dia padrão (R$)</Label>
              <Input id="valor_dia_padrao" name="valor_dia_padrao" type="number" step="0.01" />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Salvando…" : "Salvar modelo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
