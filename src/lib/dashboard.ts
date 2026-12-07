/** Blocos disponíveis no dashboard — o usuário escolhe quais ver. */
export const WIDGETS = [
  { id: "kpi_riscos_sign", label: "Indicador: riscos significativos" },
  { id: "kpi_residuais", label: "Indicador: residuais significativos" },
  { id: "kpi_acoes_vencidas", label: "Indicador: ações vencidas" },
  { id: "kpi_oport_sign", label: "Indicador: oportunidades significativas" },
  { id: "heatmap", label: "Mapa de calor GUT" },
  { id: "top_riscos", label: "Riscos prioritários" },
  { id: "por_area", label: "Gráfico: itens por área" },
  { id: "antes_depois", label: "Gráfico: avaliação × reavaliação dos riscos" },
  { id: "prazos", label: "Prazos de ações" },
  { id: "recentes", label: "Últimas revisões/atualizações" },
] as const;

export type WidgetId = (typeof WIDGETS)[number]["id"];

export const DEFAULT_WIDGETS: WidgetId[] = [
  "kpi_riscos_sign",
  "kpi_residuais",
  "kpi_acoes_vencidas",
  "kpi_oport_sign",
  "heatmap",
  "top_riscos",
  "prazos",
];

export function isWidget(id: string): id is WidgetId {
  return WIDGETS.some((w) => w.id === id);
}
