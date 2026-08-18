"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { EditarEquipamentoDialog } from "./equipamento-dialog";
import { STATUS_EQUIPAMENTO, STATUS_EQUIPAMENTO_BADGE, STATUS_EQUIPAMENTO_LABEL } from "./status";
import type { Equipamento } from "./types";

function fmtMoney(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function EstoqueView({ equipamentos }: { equipamentos: Equipamento[] }) {
  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState<string>("todos");

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return equipamentos.filter((e) => {
      const matchTermo =
        !termo ||
        e.patrimonio.toLowerCase().includes(termo) ||
        e.modelo_nome.toLowerCase().includes(termo) ||
        e.categoria_nome.toLowerCase().includes(termo);
      const matchStatus = statusFiltro === "todos" || e.status === statusFiltro;
      return matchTermo && matchStatus;
    });
  }, [equipamentos, busca, statusFiltro]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input
          placeholder="Buscar por patrimônio, modelo ou categoria..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="max-w-xs"
        />
        <div className="flex flex-wrap gap-2">
          <FiltroChip label="Todos" ativo={statusFiltro === "todos"} onClick={() => setStatusFiltro("todos")} />
          {STATUS_EQUIPAMENTO.map((s) => (
            <FiltroChip
              key={s}
              label={STATUS_EQUIPAMENTO_LABEL[s]}
              ativo={statusFiltro === s}
              onClick={() => setStatusFiltro(s)}
            />
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Patrimônio</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Modelo</TableHead>
              <TableHead className="text-right">Custo</TableHead>
              <TableHead className="text-right">Valor/dia</TableHead>
              <TableHead className="text-right">Vezes locado</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtrados.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                  Nenhum equipamento encontrado.
                </TableCell>
              </TableRow>
            ) : (
              filtrados.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="font-mono text-xs">{e.patrimonio}</TableCell>
                  <TableCell>{e.categoria_nome}</TableCell>
                  <TableCell>{e.modelo_nome}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{fmtMoney(e.valor_custo)}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{fmtMoney(e.valor_dia)}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{e.vezes_locado}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={STATUS_EQUIPAMENTO_BADGE[e.status]}>
                      {STATUS_EQUIPAMENTO_LABEL[e.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <EditarEquipamentoDialog equipamento={e} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function FiltroChip({ label, ativo, onClick }: { label: string; ativo: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
        ativo
          ? "border-accent-foreground/30 bg-accent text-accent-foreground"
          : "border-border bg-secondary text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}
