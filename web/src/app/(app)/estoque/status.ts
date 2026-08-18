export const STATUS_EQUIPAMENTO = [
  "disponivel",
  "reservado",
  "alugado",
  "em_conferencia",
  "manutencao",
] as const;

export type StatusEquipamento = (typeof STATUS_EQUIPAMENTO)[number];

export const STATUS_EQUIPAMENTO_LABEL: Record<StatusEquipamento, string> = {
  disponivel: "Disponível",
  reservado: "Reservado",
  alugado: "Alugado",
  em_conferencia: "Em Conferência",
  manutencao: "Manutenção",
};

// classes usam os tokens --ok/--warn/--danger/--info definidos em globals.css
export const STATUS_EQUIPAMENTO_BADGE: Record<StatusEquipamento, string> = {
  disponivel: "border-ok/30 bg-ok/10 text-ok",
  reservado: "border-info/30 bg-info/10 text-info",
  alugado: "border-primary/30 bg-primary/10 text-primary",
  em_conferencia: "border-warn/30 bg-warn/10 text-warn",
  manutencao: "border-danger/30 bg-danger/10 text-danger",
};
