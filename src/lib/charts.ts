// Dimensões dos gráficos — agrupam os itens da matriz por um atributo.

import { vigente, STAGE_LABELS } from "@/lib/report";
import {
  EFICACIA_LABELS,
  FREQUENCIA_LABELS,
  ORIGEM_LABELS,
  RISK_TREATMENT_LABELS,
  SIGNIFICANCE_LABELS,
  itemCode,
} from "@/domain/types";
import type { BarDatum } from "@/components/app/bar-chart";
import type { CadastrosData } from "@/lib/cadastros";
import type { RiskItem } from "@/lib/types/database";

export interface Dimensao {
  key: string;
  label: string;
  /** Categoria do item nesta dimensão (null = "Não informado"). */
  of: (i: RiskItem, cad: CadastrosData) => string | null;
}

export const DIMENSOES: Dimensao[] = [
  {
    key: "area",
    label: "Área",
    of: (i, cad) =>
      cad.areas.find(
        (a) => a.id === (i.area_id ?? cad.processos.find((p) => p.id === i.process_id)?.area_id)
      )?.nome ?? null,
  },
  { key: "processo", label: "Processo", of: (i, cad) => cad.processos.find((p) => p.id === i.process_id)?.nome ?? null },
  { key: "significancia", label: "Significância (vigente)", of: (i) => SIGNIFICANCE_LABELS[vigente(i)] },
  { key: "etapa", label: "Etapa do ciclo", of: (i) => STAGE_LABELS[i.stage] },
  { key: "parte", label: "Parte interessada", of: (i) => i.partes_interessadas },
  { key: "origem", label: "Origem", of: (i) => (i.origem ? ORIGEM_LABELS[i.origem] : null) },
  { key: "opcao", label: "Opção para abordar o risco", of: (i) => (i.treatment_option ? `${i.treatment_option} · ${RISK_TREATMENT_LABELS[i.treatment_option]}` : null) },
  { key: "frequencia", label: "Frequência de monitoramento", of: (i) => (i.monitoramento_frequencia ? FREQUENCIA_LABELS[i.monitoramento_frequencia] : null) },
  { key: "eficacia", label: "Avaliação da eficácia", of: (i) => (i.avaliacao_eficacia ? EFICACIA_LABELS[i.avaliacao_eficacia] : "Ainda não avaliada") },
];

export const SERIES_RO = ["Riscos", "Oportunidades"];

/**
 * Quantidade de itens por categoria. Com `separar`, duas séries (riscos e
 * oportunidades); senão uma série só.
 */
export function contarPor(
  dim: Dimensao,
  items: RiskItem[],
  cad: CadastrosData,
  separar: boolean
): BarDatum[] {
  const mapa = new Map<string, number[]>();
  for (const i of items) {
    const cat = dim.of(i, cad) ?? "Não informado";
    const v = mapa.get(cat) ?? (separar ? [0, 0] : [0]);
    v[separar && i.kind === "OPORTUNIDADE" ? 1 : 0]++;
    mapa.set(cat, v);
  }
  return [...mapa.entries()]
    .map(([label, values]) => ({ label, values }))
    .sort((a, b) => b.values.reduce((s, x) => s + x, 0) - a.values.reduce((s, x) => s + x, 0));
}

/** Pontuação inicial × residual (GxUxT + VIF) dos riscos já reavaliados. */
export function antesDepois(items: RiskItem[]): BarDatum[] {
  return items
    .filter((i) => i.kind === "RISCO" && i.total > 0 && i.total2 > 0)
    .sort((a, b) => b.total - a.total)
    .map((i) => ({
      label: `${itemCode(i.kind, i.seq)} · ${i.descricao}`,
      values: [i.total, i.total2],
      href: `/app/itens/${i.id}`,
    }));
}
