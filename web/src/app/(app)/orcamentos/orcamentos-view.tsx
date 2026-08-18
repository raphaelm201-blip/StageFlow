"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { STATUS_ORCAMENTO_BADGE, STATUS_ORCAMENTO_LABEL, type StatusOrcamento } from "./status";
import { OrcamentoRowActions } from "./orcamento-row-actions";

type OrcamentoItem = {
  quantidade: number;
  dias: number;
  valor_dia_unitario: number;
  subtotal: number;
  modelo_id: string;
  modelo_nome: string;
};

type Orcamento = {
  id: string;
  numero: string;
  status: StatusOrcamento;
  cliente_id: string;
  data_retirada: string;
  data_devolucao_prevista: string;
  valor_frete: number;
  desconto: number;
  observacoes: string;
  cliente_nome: string;
  itens: OrcamentoItem[];
};

type Cliente = { id: string; nome: string };
type Modelo = { id: string; nome: string; valor_dia_padrao: number; categoria: { nome: string } | null };

const fmtMoney = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const fmtDate = (date: string) =>
  date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" })
    : "—";

export function OrcamentosView({
  orcamentos,
  clientes,
  modelos,
}: {
  orcamentos: Orcamento[];
  clientes: Cliente[];
  modelos: Modelo[];
}) {
  const [busca, setBusca] = useState("");

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return orcamentos;

    return orcamentos.filter((orcamento) => {
      const texto = `${orcamento.numero} ${orcamento.cliente_nome} ${orcamento.itens
        .map((item) => item.modelo_nome)
        .join(" ")}`.toLowerCase();
      return texto.includes(termo);
    });
  }, [orcamentos, busca]);

  return (
    <div className="flex flex-col gap-4">
      <Input
        placeholder="Buscar por número, cliente ou modelo..."
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        className="max-w-xs"
      />

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Número</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Período</TableHead>
              <TableHead>Itens</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtrados.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                  Nenhum orçamento encontrado.
                </TableCell>
              </TableRow>
            ) : (
              filtrados.map((orcamento) => {
                const total = orcamento.itens.reduce((acc, item) => acc + item.subtotal, 0) + orcamento.valor_frete - orcamento.desconto;

                return (
                  <TableRow key={orcamento.id}>
                    <TableCell className="font-mono text-xs">{orcamento.numero}</TableCell>
                    <TableCell>{orcamento.cliente_nome}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {fmtDate(orcamento.data_retirada)}
                      <span className="text-muted-foreground"> → </span>
                      {fmtDate(orcamento.data_devolucao_prevista)}
                    </TableCell>
                    <TableCell>
                      {orcamento.itens.length > 0 ? (
                        <div className="flex flex-col gap-1 text-xs">
                          {orcamento.itens.map((item, index) => (
                            <span key={`${orcamento.id}-${index}`}>
                              {item.quantidade}× {item.modelo_nome} ({item.dias} dias)
                            </span>
                          ))}
                        </div>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">{fmtMoney(total)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={STATUS_ORCAMENTO_BADGE[orcamento.status]}>
                        {STATUS_ORCAMENTO_LABEL[orcamento.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <OrcamentoRowActions
                        orcamento={{
                          id: orcamento.id,
                          numero: orcamento.numero,
                          status: orcamento.status,
                          cliente_id: orcamento.cliente_id,
                          data_retirada: orcamento.data_retirada,
                          data_devolucao_prevista: orcamento.data_devolucao_prevista,
                          desconto: orcamento.desconto,
                          valor_frete: orcamento.valor_frete,
                          observacoes: orcamento.observacoes,
                          itens: orcamento.itens.map((item) => ({
                            modelo_id: item.modelo_id,
                            quantidade: item.quantidade,
                            dias: item.dias,
                            valor_dia_unitario: item.valor_dia_unitario,
                          })),
                        }}
                        clientes={clientes}
                        modelos={modelos}
                      />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
