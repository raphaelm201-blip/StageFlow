export const STATUS_ORCAMENTO = ["rascunho", "aprovado", "cancelado"] as const;

export type StatusOrcamento = (typeof STATUS_ORCAMENTO)[number];

export const STATUS_ORCAMENTO_LABEL: Record<StatusOrcamento, string> = {
  rascunho: "Rascunho",
  aprovado: "Aprovado",
  cancelado: "Cancelado",
};

// classes usam os tokens --ok/--warn/--danger/--info definidos em globals.css
export const STATUS_ORCAMENTO_BADGE: Record<StatusOrcamento, string> = {
  rascunho: "border-info/30 bg-info/10 text-info",
  aprovado: "border-ok/30 bg-ok/10 text-ok",
  cancelado: "border-danger/30 bg-danger/10 text-danger",
};
