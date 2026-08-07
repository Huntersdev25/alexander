// Motor de cálculo — GUT, VIF, VIC e significância.
// Fonte única de verdade das regras de negócio da Matriz FRXXXX.
//
// Regras oficiais (procedimento "Gerenciamento de Riscos e Oportunidades"):
//   • Risco        → GxUxT (G,U,T ∈ 1..5) e VIF = CR×LC×IA (CR,LC,IA ∈ 1..5)
//                    Significância = (GxUxT + VIF) >= 72  →  SIGN
//   • Oportunidade → VxIxC (V,I,C ∈ {1,3,9})
//                    Significância = VxIxC >= 81  →  SIGN
// A mesma regra do risco vale para a REAVALIAÇÃO (após tratamento); o risco
// residual que permanecer SIGN exige "Ações Adicionais" (item 3.6).

import type { PriorityLevel, Significance } from "./types";

/** Entradas "soltas" (number) — validadas em runtime pelas funções de cálculo. */
export interface GutScore {
  g: number;
  u: number;
  t: number;
}
export interface VifScore {
  cr: number;
  lc: number;
  ia: number;
}
export interface VicScore {
  v: number;
  i: number;
  c: number;
}

export const GUT_MAX = 125; // 5 × 5 × 5
export const VIF_MAX = 125; // 5 × 5 × 5
export const RISK_TOTAL_MAX = GUT_MAX + VIF_MAX; // 250
export const VIC_MAX = 729; // 9 × 9 × 9

/** Limiar de significância do risco: (GxUxT + VIF) >= 72. */
export const RISK_SIGN_THRESHOLD = 72;
/** Limiar de significância da oportunidade: VxIxC >= 81. */
export const OPPORTUNITY_SIGN_THRESHOLD = 81;

const ONE_TO_FIVE: ReadonlySet<number> = new Set([1, 2, 3, 4, 5]);
const VIC_VALID: ReadonlySet<number> = new Set([1, 3, 9]);

function assertOneToFive(value: number, field: string): void {
  if (!ONE_TO_FIVE.has(value)) {
    throw new RangeError(`Peso inválido para "${field}": ${value}. Use 1 a 5.`);
  }
}

function assertVicWeight(value: number, field: string): void {
  if (!VIC_VALID.has(value)) {
    throw new RangeError(`Peso VIC inválido para "${field}": ${value}. Use 1, 3 ou 9.`);
  }
}

/** Calcula GxUxT. Lança erro se algum peso for inválido. */
export function calcGut(score: GutScore): number {
  assertOneToFive(score.g, "Gravidade");
  assertOneToFive(score.u, "Urgência");
  assertOneToFive(score.t, "Tendência");
  return score.g * score.u * score.t;
}

/** Calcula o VIF = Custo do Risco × Lucro Cessante × Investimento na Ação. */
export function calcVif(score: VifScore): number {
  assertOneToFive(score.cr, "Custo do Risco");
  assertOneToFive(score.lc, "Lucro Cessante");
  assertOneToFive(score.ia, "Investimento na Ação");
  return score.cr * score.lc * score.ia;
}

/** Calcula VxIxC. Lança erro se algum peso for inválido. */
export function calcVic(score: VicScore): number {
  assertVicWeight(score.v, "Viabilidade");
  assertVicWeight(score.i, "Impacto");
  assertVicWeight(score.c, "Custo");
  return score.v * score.i * score.c;
}

/** Pontuação total do risco = GxUxT + VIF (0 a 250). Campos ausentes contam 0. */
export function riskTotal(gut: number | null | undefined, vif: number | null | undefined): number {
  return (gut ?? 0) + (vif ?? 0);
}

/**
 * Significância do RISCO: SIGN quando (GxUxT + VIF) >= 72.
 * Risco ainda não avaliado (total 0) é NSIGN.
 */
export function riskSignificance(
  gut: number | null | undefined,
  vif: number | null | undefined
): Significance {
  return riskTotal(gut, vif) >= RISK_SIGN_THRESHOLD ? "SIGN" : "NSIGN";
}

/** Significância da OPORTUNIDADE: SIGN quando VxIxC >= 81. */
export function opportunitySignificance(vic: number | null | undefined): Significance {
  return (vic ?? 0) >= OPPORTUNITY_SIGN_THRESHOLD ? "SIGN" : "NSIGN";
}

/**
 * Faixas de prioridade do risco sobre a pontuação total (GxUxT + VIF).
 *
 * A metodologia oficial define apenas SIGN/NSIGN (limiar 72). As faixas abaixo
 * são um recurso VISUAL complementar para priorizar entre os riscos já
 * significativos — a fronteira NÃO SIGNIFICATIVO/MODERADO é exatamente o
 * limiar oficial de 72, então nenhuma faixa contradiz o procedimento.
 * Limites inclusivos no piso.
 */
export interface PriorityBand {
  level: PriorityLevel;
  /** Pontuação total mínima (inclusiva) para enquadrar nesta faixa. */
  min: number;
  label: string;
  /** Cor do mapa de calor. */
  color: string;
}

export const DEFAULT_RISK_BANDS: PriorityBand[] = [
  { level: "CRITICO", min: 200, label: "Crítico", color: "#dc2626" },
  { level: "ALTO", min: 125, label: "Alto", color: "#ea580c" },
  { level: "MODERADO", min: RISK_SIGN_THRESHOLD, label: "Moderado", color: "#ca8a04" },
  { level: "NAO_SIGNIFICATIVO", min: 0, label: "Não Significativo", color: "#16a34a" },
];

/** Classifica a pontuação total de um risco em um nível de prioridade. */
export function priorityLevel(
  total: number,
  bands: PriorityBand[] = DEFAULT_RISK_BANDS
): PriorityBand {
  const ordered = [...bands].sort((a, b) => b.min - a.min);
  const match = ordered.find((band) => total >= band.min);
  // Garante retorno mesmo com faixas mal configuradas: usa a menor faixa.
  return match ?? ordered[ordered.length - 1];
}

/** Resultado consolidado da avaliação de um risco. */
export interface RiskEvaluation {
  gut: number;
  vif: number;
  total: number;
  significance: Significance;
  priority: PriorityBand;
}

export function evaluateRisk(
  gutScore: GutScore,
  vifScore: VifScore,
  bands: PriorityBand[] = DEFAULT_RISK_BANDS
): RiskEvaluation {
  const gut = calcGut(gutScore);
  const vif = calcVif(vifScore);
  const total = gut + vif;
  return {
    gut,
    vif,
    total,
    significance: riskSignificance(gut, vif),
    priority: priorityLevel(total, bands),
  };
}

/** Resultado consolidado da avaliação de uma oportunidade. */
export interface OpportunityEvaluation {
  vic: number;
  significance: Significance;
}

export function evaluateOpportunity(score: VicScore): OpportunityEvaluation {
  const vic = calcVic(score);
  return { vic, significance: opportunitySignificance(vic) };
}

/**
 * Compara a avaliação inicial × a reavaliação de um risco (prova de eficácia
 * do tratamento). Trabalha sobre a pontuação total (GxUxT + VIF), que é a
 * grandeza usada pela metodologia para decidir a significância.
 */
export interface ReassessmentDelta {
  before: number;
  after: number;
  absolute: number; // after - before (negativo = redução de risco)
  percent: number; // variação % relativa ao "before"
  improved: boolean;
  /** Risco residual permanece significativo → exige Ações Adicionais (3.6). */
  requiresAdditionalActions: boolean;
}

export function compareReassessment(
  before: { gut: number; vif: number },
  after: { gut: number; vif: number }
): ReassessmentDelta {
  const b = riskTotal(before.gut, before.vif);
  const a = riskTotal(after.gut, after.vif);
  const absolute = a - b;
  const percent = b === 0 ? 0 : (absolute / b) * 100;
  return {
    before: b,
    after: a,
    absolute,
    percent,
    improved: a < b,
    requiresAdditionalActions: a >= RISK_SIGN_THRESHOLD,
  };
}
