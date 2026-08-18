import type { StatusEquipamento } from "./status";

export type Categoria = { id: string; nome: string };

export type Modelo = {
  id: string;
  nome: string;
  categoria_id: string;
  valor_dia_padrao: number;
  valor_custo_referencia: number;
};

export type Equipamento = {
  id: string;
  patrimonio: string;
  status: StatusEquipamento;
  valor_custo: number;
  valor_dia: number;
  vezes_locado: number;
  modelo_nome: string;
  categoria_nome: string;
};
