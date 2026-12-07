// Tipos e enums do domínio — Matriz de Gerenciamento de Riscos e Oportunidades (FRXXXX).
// Fiel ao formulário "Matriz de Gerenciamento de Risco e Oportunidades - Modelo Jun 2026"
// e ao procedimento "Proced Gerenc Riscos e Oport - Modelo Jun 26 Rev 02".

/** Classificação de uma linha da matriz (coluna "Risco ou Oportunidade": R / O). */
export type ItemKind = "RISCO" | "OPORTUNIDADE";

/** Resultado de significância (colunas "Significância" da matriz). */
export type Significance = "SIGN" | "NSIGN";

export const SIGNIFICANCE_LABELS: Record<Significance, string> = {
  SIGN: "Significativo",
  NSIGN: "Não Significativo",
};

/** Origem do fator/questão (coluna "Origem"): Interna ou Externa. */
export type Origem = "I" | "E";

export const ORIGEM_LABELS: Record<Origem, string> = {
  I: "Interna",
  E: "Externa",
};

/**
 * Opções para abordar riscos — procedimento item 3.4.1.
 * Os rótulos abaixo são os oficiais do procedimento (não invente sinônimos).
 */
export type RiskTreatmentOption = "ER" | "AR" | "EF" | "MP" | "CR" | "RR";

export const RISK_TREATMENT_LABELS: Record<RiskTreatmentOption, string> = {
  ER: "Evitar o Risco",
  AR: "Assumir o Risco para perseguir uma oportunidade",
  EF: "Eliminar a fonte do Risco",
  MP: "Mudar a probabilidade ou as consequências do Risco",
  CR: "Compartilhar o Risco",
  RR: "Reter o Risco",
};

export const RISK_TREATMENT_DESCRIPTIONS: Record<RiskTreatmentOption, string> = {
  ER: "Estabelecer mecanismos para evitar que o processo ou a situação ocorra. Ex.: não especificar nem usar materiais, insumos ou fornecedores não homologados.",
  AR: "Utilizada quando se busca uma oportunidade mesmo sabendo dos riscos vinculados a essa decisão. Ex.: antecipar serviços não previstos no planejamento do mês para antecipar a entrega ao cliente.",
  EF: "Eliminar a fonte geradora do risco para que o processo possa ocorrer. Ex.: bloqueios no sistema de compras impedindo contratações fora da alçada.",
  MP: "Reduzir a probabilidade ou as consequências vinculadas ao risco. Ex.: contratar terceiros especialistas para medições quantitativas de SSO e Meio Ambiente.",
  CR: "Adotada sempre que existe necessidade de ação por terceiros. Ex.: contratação de seguro de obra; central de resíduos construída pelo prestador de coleta.",
  RR: "Adotada quando, por inviabilidade técnica ou financeira, não é possível atuar sobre o risco; a Organização convive com ele mantendo os controles existentes. NÃO pode ser adotada quando a retenção puder acarretar descumprimento de requisito legal ou entrega de produto/serviço não conforme.",
};

/** Avaliação da eficácia (procedimento item 3.9). */
export type EficaciaAvaliacao = "EFICAZ" | "NAO_EFICAZ";

export const EFICACIA_LABELS: Record<EficaciaAvaliacao, string> = {
  EFICAZ: "Ação Eficaz",
  NAO_EFICAZ: "Ação Não Eficaz",
};

/** Pesos válidos da metodologia GUT (1 a 5). */
export type GutWeight = 1 | 2 | 3 | 4 | 5;

/** Pesos válidos do Impacto Financeiro — CR, LC e IA (1 a 5). */
export type VifWeight = 1 | 2 | 3 | 4 | 5;

/** Pesos válidos da metodologia VIC (1, 3 ou 9). */
export type VicWeight = 1 | 3 | 9;

/** Avaliação GUT de um risco (blocos "Avaliação dos Riscos" e "Reavaliação dos Riscos"). */
export interface GutScore {
  g: GutWeight;
  u: GutWeight;
  t: GutWeight;
}

/**
 * Impacto Financeiro de um risco.
 * cr Custo do Risco · lc Lucro Cessante · ia Investimento na Ação.
 * VIF = cr × lc × ia.
 */
export interface VifScore {
  cr: VifWeight;
  lc: VifWeight;
  ia: VifWeight;
}

/** Avaliação VIC de uma oportunidade (bloco "Avaliação das Oportunidades"). */
export interface VicScore {
  v: VicWeight;
  i: VicWeight;
  c: VicWeight;
}

/** Nível de prioridade derivado da pontuação total do risco (mapa de calor). */
export type PriorityLevel = "NAO_SIGNIFICATIVO" | "MODERADO" | "ALTO" | "CRITICO";

/** Frequência de monitoramento das ações — lista fixa (Análise da Ferramenta). */
export type MonitoramentoFrequencia = "MENSAL" | "TRIMESTRAL" | "SEMESTRAL" | "ANUAL";

export const FREQUENCIA_LABELS: Record<MonitoramentoFrequencia, string> = {
  MENSAL: "Mensal",
  TRIMESTRAL: "Trimestral",
  SEMESTRAL: "Semestral",
  ANUAL: "Anual",
};

/** Tipo do requisito vinculado a uma necessidade/expectativa. */
export type RequisitoTipo = "LEGAL" | "NORMATIVO";

export const REQUISITO_TIPO_LABELS: Record<RequisitoTipo, string> = {
  LEGAL: "Legal",
  NORMATIVO: "Normativo",
};

/**
 * Identificador de controle do item — sequencial por organização e tipo.
 * Ex.: R0001 (risco), O0001 (oportunidade).
 */
export function itemCode(kind: ItemKind, seq: number | null | undefined): string {
  if (!seq) return kind === "RISCO" ? "R————" : "O————";
  return `${kind === "RISCO" ? "R" : "O"}${String(seq).padStart(4, "0")}`;
}

/** Rótulo do item no relatório. Ex.: "Risco #01", "Oportunidade #01". */
export function itemLabel(kind: ItemKind, seq: number | null | undefined): string {
  const n = seq ? String(seq).padStart(2, "0") : "—";
  return `${kind === "RISCO" ? "Risco" : "Oportunidade"} #${n}`;
}
