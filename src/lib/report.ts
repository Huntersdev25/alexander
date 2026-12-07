// Definição dos relatórios (PDF e Excel) da Matriz de Riscos e Oportunidades.
// A ordem dos campos segue o documento "Análise da Ferramenta de Gestão de
// Risco"; o usuário escolhe quais campos e quais itens entram.

import {
  opportunitySignificance,
  riskSignificance,
  compareReassessment,
} from "@/domain/scoring";
import {
  EFICACIA_LABELS,
  FREQUENCIA_LABELS,
  ORIGEM_LABELS,
  RISK_TREATMENT_LABELS,
  SIGNIFICANCE_LABELS,
} from "@/domain/types";
import { formatDate } from "@/lib/utils";
import type { Area, ItemKind, ItemStage, Process, RiskItem } from "@/lib/types/database";

export interface ReportRow {
  item: RiskItem;
  area?: Area;
  processo?: Process;
}

type Val = (r: ReportRow) => string | null;

export interface ReportField {
  key: string;
  label: (kind: ItemKind) => string;
  /** Rótulo único no seletor de campos. */
  pick: string;
  value: Val;
}

const freq = (f: RiskItem["monitoramento_frequencia"]) => (f ? FREQUENCIA_LABELS[f] : null);

const avaliacaoRisco = (g: number | null, u: number | null, t: number | null, gut: number, cr: number | null, lc: number | null, ia: number | null, vif: number) =>
  gut + vif === 0
    ? null
    : `G=${g ?? "-"}  U=${u ?? "-"}  T=${t ?? "-"}  →  GxUxT=${gut}\n` +
      `CR=${cr ?? "-"}  LC=${lc ?? "-"}  IA=${ia ?? "-"}  →  VIF=${vif}\n` +
      `GxUxT + VIF = ${gut + vif}`;

/** Todos os campos possíveis (união de risco e oportunidade). */
export const FIELDS: Record<string, ReportField> = {
  partes: { key: "partes", pick: "Partes Interessadas", label: () => "Partes Interessadas", value: (r) => r.item.partes_interessadas },
  necessidades: { key: "necessidades", pick: "Necessidades / Expectativas", label: () => "Necessidades / Expectativas", value: (r) => r.item.necessidades },
  fator: { key: "fator", pick: "Fator ou Questão", label: () => "Fator ou Questão", value: (r) => r.item.fator_questao },
  origem: { key: "origem", pick: "Origem", label: () => "Origem", value: (r) => (r.item.origem ? `${r.item.origem} · ${ORIGEM_LABELS[r.item.origem]}` : null) },
  descricao: {
    key: "descricao",
    pick: "Descrição do Risco / da Oportunidade",
    label: (k) => (k === "RISCO" ? "Descrição do Risco" : "Descrição da Oportunidade"),
    value: (r) => r.item.descricao_detalhe ?? r.item.descricao,
  },
  efeito: { key: "efeito", pick: "Efeito", label: () => "Efeito", value: (r) => r.item.efeito },
  avaliacao: {
    key: "avaliacao",
    pick: "Avaliação",
    label: (k) => (k === "RISCO" ? "Avaliação do Risco" : "Avaliação da Oportunidade"),
    value: ({ item: i }) =>
      i.kind === "RISCO"
        ? avaliacaoRisco(i.g, i.u, i.t, i.gut, i.cr, i.lc, i.ia, i.vif)
        : i.vic > 0
          ? `V=${i.v ?? "-"}  I=${i.i ?? "-"}  C=${i.c ?? "-"}  →  VxIxC=${i.vic}`
          : null,
  },
  significancia: {
    key: "significancia",
    pick: "Significância",
    label: () => "Significância",
    value: ({ item: i }) => {
      if (i.kind === "RISCO") {
        if (i.total === 0) return null;
        const s = riskSignificance(i.gut, i.vif);
        return `${s} · ${SIGNIFICANCE_LABELS[s]} (${i.total})`;
      }
      if (i.vic === 0) return null;
      const s = opportunitySignificance(i.vic);
      return `${s} · ${SIGNIFICANCE_LABELS[s]} (${i.vic})`;
    },
  },
  opcao: {
    key: "opcao",
    pick: "Opções para Abordar os Riscos",
    label: () => "Opções para Abordar os Riscos",
    value: (r) => (r.item.treatment_option ? `${r.item.treatment_option} · ${RISK_TREATMENT_LABELS[r.item.treatment_option]}` : null),
  },
  prevencao: { key: "prevencao", pick: "Ações de Prevenção", label: () => "Ações de Prevenção", value: (r) => r.item.acoes_prevencao },
  mitigacao: { key: "mitigacao", pick: "Ações de Mitigação", label: () => "Ações de Mitigação", value: (r) => r.item.acoes_mitigacao },
  captacao: { key: "captacao", pick: "Ações para Captar as Oportunidades", label: () => "Ações para Captar as Oportunidades", value: (r) => r.item.acoes_captacao },
  metodo: { key: "metodo", pick: "Método/Ferramenta de Monitoramento", label: () => "Método/Ferramenta de Monitoramento", value: (r) => r.item.monitoramento_metodo },
  frequencia: { key: "frequencia", pick: "Frequência de Monitoramento", label: () => "Frequência de Monitoramento", value: (r) => freq(r.item.monitoramento_frequencia) },
  reavaliacao: {
    key: "reavaliacao",
    pick: "Reavaliação dos Riscos",
    label: () => "Reavaliação dos Riscos",
    value: ({ item: i }) => {
      const base = avaliacaoRisco(i.g2, i.u2, i.t2, i.gut2, i.cr2, i.lc2, i.ia2, i.vif2);
      if (!base) return null;
      const s = riskSignificance(i.gut2, i.vif2);
      const d = i.total > 0 ? compareReassessment({ gut: i.gut, vif: i.vif }, { gut: i.gut2, vif: i.vif2 }) : null;
      return `${base}  →  ${s}${d ? `  (${d.improved ? "redução" : "aumento"} de ${Math.abs(Math.round(d.percent))}%)` : ""}`;
    },
  },
  adicionais: { key: "adicionais", pick: "Ações Adicionais", label: () => "Ações Adicionais", value: (r) => r.item.acoes_adicionais },
  metodo2: { key: "metodo2", pick: "Método/Ferramenta de Monitoramento (residual)", label: () => "Método/Ferramenta de Monitoramento", value: (r) => r.item.monitoramento_metodo2 },
  frequencia2: { key: "frequencia2", pick: "Frequência de Monitoramento (residual)", label: () => "Frequência de Monitoramento", value: (r) => freq(r.item.monitoramento_frequencia2) },
  eficacia: {
    key: "eficacia",
    pick: "Avaliação da Eficácia",
    label: () => "Avaliação da Eficácia",
    value: (r) =>
      r.item.avaliacao_eficacia
        ? `${EFICACIA_LABELS[r.item.avaliacao_eficacia]}${r.item.eficacia_observacao ? ` — ${r.item.eficacia_observacao}` : ""}`
        : null,
  },
};

/** Ordem do relatório de avaliação de RISCOS (documento de análise). */
export const RISK_ORDER = [
  "partes", "necessidades", "fator", "origem", "descricao", "efeito",
  "avaliacao", "significancia", "opcao", "prevencao", "mitigacao",
  "metodo", "frequencia", "reavaliacao", "adicionais", "metodo2", "frequencia2",
  // Não listado na ordem do documento, mas presente na matriz (Out 2026):
  "eficacia",
];

/** Ordem do relatório de avaliação de OPORTUNIDADES (documento de análise). */
export const OPP_ORDER = [
  "partes", "necessidades", "fator", "origem", "descricao", "efeito",
  "avaliacao", "significancia", "captacao", "metodo", "frequencia", "eficacia",
];

/** Campos oferecidos no seletor, sem repetição, na ordem do risco + oportunidade. */
export const PICKABLE = [...new Set([...RISK_ORDER, ...OPP_ORDER])].map((k) => FIELDS[k]);

export function fieldsFor(kind: ItemKind, selected: Set<string>): ReportField[] {
  return (kind === "RISCO" ? RISK_ORDER : OPP_ORDER)
    .filter((k) => selected.has(k))
    .map((k) => FIELDS[k]);
}

// ---------------------------------------------------------------------------
// Rastreabilidade (preenchimento automático)
// ---------------------------------------------------------------------------

export const TRACE = {
  responsavel: {
    label: "Gestor da Área / Responsável pelo Risco ou Oportunidade",
    value: (r: ReportRow) =>
      [r.area?.gestor, r.processo?.responsavel].filter(Boolean).join(" / ") || "—",
  },
  revisor: {
    label: "Responsável pela Revisão/Atualização",
    value: (r: ReportRow) => r.item.revisado_por ?? "—",
  },
  data: {
    label: "Data da Última Atualização",
    value: (r: ReportRow) => formatDate(r.item.revisado_em ?? r.item.updated_at),
  },
};

// ---------------------------------------------------------------------------
// Filtros (compartilhados por relatórios e gráficos)
// ---------------------------------------------------------------------------

export interface ReportFilters {
  area: string;
  processo: string;
  tipo: "" | ItemKind;
  significancia: "" | "SIGN" | "NSIGN";
  estagio: "" | ItemStage;
}

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

function get(p: Params, k: string): string {
  if (p instanceof URLSearchParams) return p.get(k) ?? "";
  const v = p[k];
  return typeof v === "string" ? v : Array.isArray(v) ? v[0] ?? "" : "";
}

function getAll(p: Params, k: string): string[] {
  if (p instanceof URLSearchParams) return p.getAll(k);
  const v = p[k];
  return typeof v === "string" ? [v] : Array.isArray(v) ? v : [];
}

export function parseFilters(p: Params): ReportFilters {
  const tipo = get(p, "tipo");
  const sig = get(p, "significancia");
  return {
    area: get(p, "area"),
    processo: get(p, "processo"),
    tipo: tipo === "RISCO" || tipo === "OPORTUNIDADE" ? tipo : "",
    significancia: sig === "SIGN" || sig === "NSIGN" ? sig : "",
    estagio: get(p, "estagio") in STAGE_LABELS ? (get(p, "estagio") as ItemStage) : "",
  };
}

/** Campos escolhidos; sem escolha explícita, todos. */
export function parseFields(p: Params): Set<string> {
  const chosen = getAll(p, "campos").filter((k) => k in FIELDS);
  return new Set(chosen.length > 0 ? chosen : Object.keys(FIELDS));
}

/**
 * Inclui (ou não) a rastreabilidade — padrão: incluir. O formulário envia um
 * "0" oculto sempre e um "1" quando a caixa está marcada.
 */
export function parseTrace(p: Params): boolean {
  const v = getAll(p, "rastreabilidade");
  return v.length === 0 || v.includes("1");
}

/** Significância vigente: a residual, quando o risco já foi reavaliado. */
export function vigente(i: RiskItem): "SIGN" | "NSIGN" {
  if (i.kind === "OPORTUNIDADE") return opportunitySignificance(i.vic);
  return i.total2 > 0 ? riskSignificance(i.gut2, i.vif2) : riskSignificance(i.gut, i.vif);
}

export function applyFilters(
  items: RiskItem[],
  f: ReportFilters,
  processos: Process[]
): RiskItem[] {
  const areaDe = (i: RiskItem) =>
    i.area_id ?? processos.find((p) => p.id === i.process_id)?.area_id ?? null;
  return items.filter(
    (i) =>
      (!f.area || areaDe(i) === f.area) &&
      (!f.processo || i.process_id === f.processo) &&
      (!f.tipo || i.kind === f.tipo) &&
      (!f.significancia || vigente(i) === f.significancia) &&
      (!f.estagio || i.stage === f.estagio)
  );
}

/** Ordena para relatório: processo, depois riscos e oportunidades pelo número. */
export function sortForReport(items: RiskItem[], processos: Process[]): RiskItem[] {
  const nome = (id: string) => processos.find((p) => p.id === id)?.nome ?? "";
  return [...items].sort(
    (a, b) =>
      nome(a.process_id).localeCompare(nome(b.process_id), "pt-BR") ||
      (a.kind === b.kind ? 0 : a.kind === "RISCO" ? -1 : 1) ||
      a.seq - b.seq
  );
}

export const STAGE_LABELS: Record<ItemStage, string> = {
  IDENTIFICACAO: "Identificação",
  AVALIACAO: "Avaliação",
  TRATAMENTO: "Tratamento",
  REAVALIACAO: "Reavaliação",
  EFICACIA: "Eficácia",
  ENCERRADO: "Encerrado",
};
