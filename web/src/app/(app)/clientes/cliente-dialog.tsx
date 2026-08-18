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
import { criarCliente } from "./actions";

export function NovoClienteDialog() {
  const [open, setOpen] = useState(false);
  const { pending, onSubmit } = useServerAction(criarCliente, () => {
    toast.success("Cliente cadastrado.");
    setOpen(false);
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>+ Novo cliente</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo cliente</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="nome">Nome / Razão social</Label>
              <Input id="nome" name="nome" placeholder="Ex: Buffet Jardim das Rosas" required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="tipo_pessoa">Tipo</Label>
              <Select name="tipo_pessoa" defaultValue="juridica">
                <SelectTrigger id="tipo_pessoa" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="juridica">Pessoa jurídica</SelectItem>
                  <SelectItem value="fisica">Pessoa física</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="documento">CPF/CNPJ</Label>
              <Input id="documento" name="documento" placeholder="00.000.000/0000-00" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="telefone">Telefone</Label>
              <Input id="telefone" name="telefone" placeholder="(11) 99999-0000" />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" name="email" type="email" placeholder="contato@cliente.com" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="contato_nome">Nome do contato / responsável</Label>
            <Input id="contato_nome" name="contato_nome" placeholder="Ex: Marcos Silva" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="endereco">Endereço</Label>
            <Input id="endereco" name="endereco" placeholder="Rua, número, bairro, cidade" />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Salvando…" : "Salvar cliente"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
