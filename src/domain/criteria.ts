// Tabelas de critérios — transcritas da Matriz FRXXXX (abas GUT, VIF e VIC) e do
// procedimento "Gerenciamento de Riscos e Oportunidades" (itens 3.3, 3.5 e 3.7).
// Alimentam os selects e a ajuda contextual do formulário.

import type { GutWeight, VicWeight, VifWeight } from "./types";

export interface CriterionRow<W extends number> {
  peso: W;
  parametro: string;
  descricao: string;
}

// ---------------------------------------------------------------------------
// Matriz GUT — avaliação e reavaliação dos riscos (3.3 / 3.5)
// ---------------------------------------------------------------------------

/** Gravidade (G) — "Os efeitos são..." */
export const GRAVIDADE: CriterionRow<GutWeight>[] = [
  {
    peso: 1,
    parametro: "Sem Gravidade",
    descricao:
      "Não afeta a entrega dos serviços em conformidade com os requisitos aplicáveis; não afeta a saúde e a integridade física do trabalhador e não gera impactos ambientais.",
  },
  {
    peso: 2,
    parametro: "Pouco Grave",
    descricao:
      "Pode gerar atraso na execução das atividades; potencializa o aumento de saídas não conformes sem que a entrega para o Cliente seja comprometida; potencializa a ocorrência de incidentes sem lesão e gera impactos ambientais reversíveis a curto prazo.",
  },
  {
    peso: 3,
    parametro: "Grave",
    descricao:
      "Gera atraso na execução das atividades; potencializa o aumento de saídas não conformes e pode afetar a entrega para o Cliente; potencializa a ocorrência de incidentes com lesão e gera impactos ambientais reversíveis a médio prazo.",
  },
  {
    peso: 4,
    parametro: "Muito Grave",
    descricao:
      "Paralisa as atividades da Organização por até um dia; potencializa o aumento de saídas não conformes e pode afetar a entrega para o Cliente; potencializa a geração de lesões e/ou doenças incapacitantes de forma temporária e potencializa a geração de impactos ambientais reversíveis a longo prazo.",
  },
  {
    peso: 5,
    parametro: "Extremamente Grave",
    descricao:
      "Paralisa as atividades da Organização por mais de um dia; potencializa o aumento de saídas não conformes e afeta a entrega para o Cliente; potencializa a geração de lesões e/ou doenças incapacitantes de forma permanente ou fatais e potencializa a geração de impactos ambientais irreversíveis.",
  },
];

/** Urgência (U) — "A implementação de ações é..." */
export const URGENCIA: CriterionRow<GutWeight>[] = [
  { peso: 1, parametro: "Sem Urgência (Pode Esperar)", descricao: "As ações devem ser implantadas em um prazo não superior a 180 dias." },
  { peso: 2, parametro: "Pouco Urgente", descricao: "As ações devem ser implantadas em um prazo máximo de 30 dias." },
  { peso: 3, parametro: "Urgente", descricao: "As ações devem ser implantadas em um prazo máximo de 15 dias." },
  { peso: 4, parametro: "Muito Urgente", descricao: "As ações devem ser implantadas em um prazo máximo de 10 dias." },
  { peso: 5, parametro: "Extremamente Urgente (Precisa de Ação Imediata)", descricao: "As ações devem ser implantadas em um prazo máximo de 5 dias." },
];

/** Tendência (T) — "Se nada for feito..." */
export const TENDENCIA: CriterionRow<GutWeight>[] = [
  { peso: 1, parametro: "Não há Tendência de Piorar", descricao: "Não há previsão de piora pelos próximos 12 meses." },
  { peso: 2, parametro: "Irá Piorar a Longo Prazo", descricao: "Irá piorar em um prazo superior a 6 meses e menor que 12 meses." },
  { peso: 3, parametro: "Irá Piorar a Médio Prazo", descricao: "Irá piorar em um prazo entre 3 e 6 meses." },
  { peso: 4, parametro: "Irá Piorar em Curto Prazo", descricao: "Irá piorar em um prazo de até 1 mês." },
  { peso: 5, parametro: "Irá Piorar Rapidamente", descricao: "Irá piorar em um prazo de até uma semana." },
];

// ---------------------------------------------------------------------------
// Impacto Financeiro (VIF) — CR × LC × IA (3.3.5 / 3.5.5)
// ---------------------------------------------------------------------------

/**
 * Custo do Risco (CR) — impacto financeiro, operacional, legal, ambiental e
 * reputacional do custo TOTAL de exposição ao risco (não apenas da ocorrência).
 */
export const CUSTO_DO_RISCO: CriterionRow<VifWeight>[] = [
  { peso: 1, parametro: "Até R$ 100.000,00", descricao: "Quando o custo do risco materializado for de até R$ 100.000,00." },
  { peso: 2, parametro: "Acima de R$ 100.000,00 e menor que R$ 1.000.000,00", descricao: "Quando o custo do risco materializado for acima de R$ 100.000,00 e menor que R$ 1.000.000,00." },
  { peso: 3, parametro: "Acima de R$ 1.000.000,00 e menor que R$ 5.000.000,00", descricao: "Quando o custo do risco materializado for acima de R$ 1.000.000,00 e menor que R$ 5.000.000,00." },
  { peso: 4, parametro: "Acima de R$ 5.000.000,00 e menor que R$ 10.000.000,00", descricao: "Quando o custo do risco materializado for acima de R$ 5.000.000,00 e menor que R$ 10.000.000,00." },
  { peso: 5, parametro: "Acima de R$ 10.000.000,00", descricao: "Quando o custo do risco materializado for acima de R$ 10.000.000,00." },
];

/**
 * Lucro Cessante (LC) — percentual do lucro previsto que se deixa de obter.
 * LC = Receita esperada − Custos evitáveis, ou
 * LC = Volume não produzido × Margem unitária perdida.
 */
export const LUCRO_CESSANTE: CriterionRow<VifWeight>[] = [
  { peso: 1, parametro: "Até 10%", descricao: "Quando o lucro cessante for de até 10% do lucro previsto." },
  { peso: 2, parametro: "Acima de 10% e menor que 20%", descricao: "Quando o lucro cessante for acima de 10% e menor que 20% do lucro previsto." },
  { peso: 3, parametro: "Acima de 20% e menor que 50%", descricao: "Quando o lucro cessante for acima de 20% e menor que 50% do lucro previsto." },
  { peso: 4, parametro: "Acima de 50% e menor que 100%", descricao: "Quando o lucro cessante for acima de 50% e menor que 100% do lucro previsto." },
  { peso: 5, parametro: "100%", descricao: "Quando o lucro cessante for de 100% do lucro previsto." },
];

/** Investimento na Ação (IA) — recursos aplicados para tratar o risco. */
export const INVESTIMENTO_NA_ACAO: CriterionRow<VifWeight>[] = [
  { peso: 1, parametro: "Até R$ 10.000,00", descricao: "Quando o valor do investimento necessário para abordar/dar tratamento ao risco identificado for de até R$ 10.000,00." },
  { peso: 2, parametro: "Acima de R$ 10.000,00 e menor que R$ 100.000,00", descricao: "Quando o valor do investimento necessário para abordar/dar tratamento ao risco identificado for acima de R$ 10.000,00 e menor que R$ 100.000,00." },
  { peso: 3, parametro: "Acima de R$ 100.000,00 e menor que R$ 500.000,00", descricao: "Quando o valor do investimento necessário para abordar/dar tratamento ao risco identificado for acima de R$ 100.000,00 e menor que R$ 500.000,00." },
  { peso: 4, parametro: "Acima de R$ 500.000,00 e menor que R$ 1.000.000,00", descricao: "Quando o valor do investimento necessário para abordar/dar tratamento ao risco identificado for acima de R$ 500.000,00 e menor que R$ 1.000.000,00." },
  { peso: 5, parametro: "Acima de R$ 1.000.000,00", descricao: "Quando o valor do investimento necessário para abordar/dar tratamento ao risco identificado for acima de R$ 1.000.000,00." },
];

// ---------------------------------------------------------------------------
// Matriz VIC — avaliação das oportunidades (3.7)
// ---------------------------------------------------------------------------

/** Viabilidade (V) — "A solução encontrada é de..." */
export const VIABILIDADE: CriterionRow<VicWeight>[] = [
  { peso: 1, parametro: "Difícil Implantação", descricao: "Necessidade de contratação de provedor externo para implantação das ações." },
  { peso: 3, parametro: "Razoável Implantação", descricao: "Mão de obra própria com necessidade de aquisição de recursos (equipamentos, maquinários, insumos e materiais) e com prazo de implantação superior a um mês." },
  { peso: 9, parametro: "Fácil Implantação", descricao: "Mão de obra própria com uso de recursos (equipamentos, maquinários, insumos e materiais) disponíveis no Contrato/Unidade e com prazo de implantação de até um mês." },
];

/** Impacto (I) — "A solução encontrada terá..." */
export const IMPACTO: CriterionRow<VicWeight>[] = [
  { peso: 1, parametro: "Baixo Impacto", descricao: "Propiciará adequações aos processos; ao ambiente de trabalho e à infraestrutura existente." },
  { peso: 3, parametro: "Médio Impacto", descricao: "Irá melhorar os processos; o ambiente de trabalho; a proteção à saúde e o bem estar do colaborador; a proteção e preservação do Meio Ambiente, bem como o uso racional de recursos, mas não de forma significativa." },
  { peso: 9, parametro: "Alto Impacto", descricao: "Irá melhorar significativamente os processos; o ambiente de trabalho; a proteção à saúde e o bem estar do colaborador; a proteção e preservação do Meio Ambiente, bem como o uso racional de recursos." },
];

/** Custo (C) — "A solução encontrada será de..." */
export const CUSTO: CriterionRow<VicWeight>[] = [
  { peso: 1, parametro: "Alto Custo", descricao: "Acima de R$ 10.001,00." },
  { peso: 3, parametro: "Médio Custo", descricao: "De R$ 2.001,00 até R$ 10.000,00." },
  { peso: 9, parametro: "Baixo Custo", descricao: "Até R$ 2.000,00." },
];

export const GUT_WEIGHTS: GutWeight[] = [1, 2, 3, 4, 5];
export const VIF_WEIGHTS: VifWeight[] = [1, 2, 3, 4, 5];
export const VIC_WEIGHTS: VicWeight[] = [1, 3, 9];

// ---------------------------------------------------------------------------
// Conversores auxiliares — derivam o peso a partir do valor real informado.
// Facilitam o preenchimento sem alterar a metodologia (o peso continua sendo
// o único dado usado no cálculo).
// ---------------------------------------------------------------------------

/** Peso do Custo do Risco a partir do valor em R$. */
export function pesoCustoDoRisco(valorRS: number): VifWeight {
  if (valorRS <= 100_000) return 1;
  if (valorRS < 1_000_000) return 2;
  if (valorRS < 5_000_000) return 3;
  if (valorRS < 10_000_000) return 4;
  return 5;
}

/** Peso do Lucro Cessante a partir do percentual (0–100) do lucro previsto. */
export function pesoLucroCessante(percentual: number): VifWeight {
  if (percentual <= 10) return 1;
  if (percentual < 20) return 2;
  if (percentual < 50) return 3;
  if (percentual < 100) return 4;
  return 5;
}

/** Peso do Investimento na Ação a partir do valor em R$. */
export function pesoInvestimentoNaAcao(valorRS: number): VifWeight {
  if (valorRS <= 10_000) return 1;
  if (valorRS < 100_000) return 2;
  if (valorRS < 500_000) return 3;
  if (valorRS < 1_000_000) return 4;
  return 5;
}

/** Peso do Custo (VIC) a partir do valor em R$ da solução. */
export function pesoCustoOportunidade(valorRS: number): VicWeight {
  if (valorRS <= 2_000) return 9; // Baixo custo
  if (valorRS <= 10_000) return 3; // Médio custo
  return 1; // Alto custo
}

// ---------------------------------------------------------------------------
// Registro dos critérios — base dos parâmetros por cliente.
//
// Os parâmetros de avaliação são FIXOS para o usuário. Só o Administrador do
// Sistema pode alterá-los, e a alteração vale apenas para o cliente
// (organização) que a solicitou; os demais seguem o padrão abaixo.
// ---------------------------------------------------------------------------

export type CriterioKey =
  | "GRAVIDADE"
  | "URGENCIA"
  | "TENDENCIA"
  | "CUSTO_DO_RISCO"
  | "LUCRO_CESSANTE"
  | "INVESTIMENTO_NA_ACAO"
  | "VIABILIDADE"
  | "IMPACTO"
  | "CUSTO";

export interface CriterioDef {
  key: CriterioKey;
  label: string;
  grupo: "Matriz GUT" | "Impacto Financeiro (VIF)" | "Matriz VIC (Oportunidades)";
  rows: CriterionRow<number>[];
}

export const CRITERIOS: CriterioDef[] = [
  { key: "GRAVIDADE", label: "Gravidade (G)", grupo: "Matriz GUT", rows: GRAVIDADE },
  { key: "URGENCIA", label: "Urgência (U)", grupo: "Matriz GUT", rows: URGENCIA },
  { key: "TENDENCIA", label: "Tendência (T)", grupo: "Matriz GUT", rows: TENDENCIA },
  { key: "CUSTO_DO_RISCO", label: "Custo do Risco (CR)", grupo: "Impacto Financeiro (VIF)", rows: CUSTO_DO_RISCO },
  { key: "LUCRO_CESSANTE", label: "Lucro Cessante (LC)", grupo: "Impacto Financeiro (VIF)", rows: LUCRO_CESSANTE },
  { key: "INVESTIMENTO_NA_ACAO", label: "Investimento na Ação (IA)", grupo: "Impacto Financeiro (VIF)", rows: INVESTIMENTO_NA_ACAO },
  { key: "VIABILIDADE", label: "Viabilidade (V)", grupo: "Matriz VIC (Oportunidades)", rows: VIABILIDADE },
  { key: "IMPACTO", label: "Impacto (I)", grupo: "Matriz VIC (Oportunidades)", rows: IMPACTO },
  { key: "CUSTO", label: "Custo (C)", grupo: "Matriz VIC (Oportunidades)", rows: CUSTO },
];

export type CriteriaSet = Record<CriterioKey, CriterionRow<number>[]>;

/** Parâmetros efetivos de um cliente: padrão + alterações do administrador. */
export interface CriteriaOverrideRow {
  criterio: string;
  peso: number;
  parametro: string;
  descricao: string;
}

export function resolveCriteria(overrides: CriteriaOverrideRow[]): {
  criteria: CriteriaSet;
  /** Critérios que diferem do padrão para este cliente. */
  customized: Set<CriterioKey>;
} {
  const customized = new Set<CriterioKey>();
  const criteria = {} as CriteriaSet;
  for (const def of CRITERIOS) {
    criteria[def.key] = def.rows.map((row) => {
      const o = overrides.find((x) => x.criterio === def.key && x.peso === row.peso);
      if (!o) return row;
      customized.add(def.key);
      return { peso: row.peso, parametro: o.parametro, descricao: o.descricao };
    });
  }
  return { criteria, customized };
}
