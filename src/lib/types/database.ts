// Tipos do banco — espelham supabase/migrations/0001..0003.
// Mantido à mão (sem geração automática) para o MVP.

export type ItemKind = "RISCO" | "OPORTUNIDADE";
export type Significance = "SIGN" | "NSIGN";
export type RiskTreatmentOption = "ER" | "AR" | "EF" | "MP" | "CR" | "RR";
export type OrigemTipo = "I" | "E";
export type EficaciaAvaliacao = "EFICAZ" | "NAO_EFICAZ";
export type ItemStage =
  | "IDENTIFICACAO"
  | "AVALIACAO"
  | "TRATAMENTO"
  | "REAVALIACAO"
  | "EFICACIA"
  | "ENCERRADO";
export type OrgRole =
  | "ADMIN"
  | "ELABORADOR"
  | "VERIFICADOR"
  | "APROVADOR"
  | "LEITOR";
export type MonitoramentoFrequencia = "MENSAL" | "TRIMESTRAL" | "SEMESTRAL" | "ANUAL";
export type RequisitoTipo = "LEGAL" | "NORMATIVO";
export type ActionStatus =
  | "PENDENTE"
  | "EM_ANDAMENTO"
  | "CONCLUIDA"
  | "CANCELADA";

export type Organization = {
  id: string;
  nome: string;
  sgi: string | null;
  setor: string | null;
  plano: string;
  created_at: string;
}

export type Membership = {
  id: string;
  org_id: string;
  user_id: string;
  nome: string | null;
  email: string | null;
  role: OrgRole;
  created_at: string;
}

export type Area = {
  id: string;
  org_id: string;
  nome: string;
  descricao: string | null;
  gestor: string | null;
  cargo: string | null;
  email: string | null;
  celular: string | null;
  data_inicio_gestao: string | null;
  created_at: string;
}

export type Process = {
  id: string;
  org_id: string;
  area_id: string | null;
  nome: string;
  responsavel: string | null;
  cargo: string | null;
  email: string | null;
  celular: string | null;
  data_inicio_gestao: string | null;
  descricao: string | null;
  registro: string | null;
  rev: number;
  data_atualizacao: string | null;
  created_at: string;
}

export type ParteInteressada = {
  id: string;
  org_id: string;
  nome: string;
  descricao: string | null;
  created_at: string;
}

export type Necessidade = {
  id: string;
  org_id: string;
  parte_id: string;
  descricao: string;
  requisitos_vinculados: boolean;
  created_at: string;
}

export type Requisito = {
  id: string;
  org_id: string;
  necessidade_id: string;
  tipo: RequisitoTipo;
  descricao: string;
  created_at: string;
}

export type Fator = {
  id: string;
  org_id: string;
  necessidade_id: string;
  descricao: string;
  origem: OrigemTipo;
  created_at: string;
}

/** Cadastro de Risco / Cadastro de Oportunidade. */
export type CatalogoItem = {
  id: string;
  org_id: string;
  kind: ItemKind;
  nome: string;
  descricao: string | null;
  created_at: string;
}

export type Efeito = {
  id: string;
  org_id: string;
  kind: ItemKind;
  descricao: string;
  created_at: string;
}

export type Responsavel = {
  id: string;
  org_id: string;
  nome: string;
  cargo: string | null;
  created_at: string;
}

export type CriteriaOverride = {
  id: string;
  org_id: string;
  criterio: string;
  peso: number;
  parametro: string;
  descricao: string;
  updated_at: string;
}

export type UserPreferences = {
  id: string;
  org_id: string;
  membership_id: string;
  dashboard_widgets: string[];
  updated_at: string;
}

export type RiskItem = {
  id: string;
  org_id: string;
  process_id: string;
  area_id: string | null;
  /** Legado (antes da numeração automática). Não é mais editado. */
  item_num: number | null;
  /** Identificador sequencial por organização e tipo — R0001 / O0001. */
  seq: number;

  // Vínculos com o módulo Cadastro (as colunas de texto guardam o retrato).
  parte_id: string | null;
  necessidade_id: string | null;
  fator_id: string | null;
  catalogo_id: string | null;
  efeito_id: string | null;

  // Bloco 1 — Contexto Organizacional
  partes_interessadas: string | null;
  necessidades: string | null;
  fator_questao: string | null;
  origem: OrigemTipo | null;

  // Bloco 2 — Identificação dos Riscos e Oportunidades
  kind: ItemKind;
  /** Nome do risco/oportunidade (cadastro). */
  descricao: string;
  /** Descrição do risco/oportunidade (cadastro). */
  descricao_detalhe: string | null;
  efeito: string | null;

  // Bloco 3 — Avaliação dos Riscos: GUT + Impacto Financeiro (VIF)
  g: number | null;
  u: number | null;
  t: number | null;
  gut: number; // gerado: g × u × t

  cr: number | null; // Custo do Risco (peso 1..5)
  lc: number | null; // Lucro Cessante (peso 1..5)
  ia: number | null; // Investimento na Ação (peso 1..5)
  vif: number; // gerado: cr × lc × ia

  total: number; // gerado: gut + vif — SIGN quando >= 72

  // Memória de cálculo (não entra no VIF)
  custo_do_risco_valor: number | null;
  lucro_cessante_valor: number | null;
  investimento_em_acao_valor: number | null;

  // Bloco 4 — Tratamento dos Riscos
  treatment_option: RiskTreatmentOption | null;
  acoes_prevencao: string | null;
  acoes_mitigacao: string | null;
  /** Monitoramento das ações de tratamento (risco ou oportunidade). */
  monitoramento_metodo: string | null;
  monitoramento_frequencia: MonitoramentoFrequencia | null;

  // Bloco 5 — Reavaliação dos Riscos
  g2: number | null;
  u2: number | null;
  t2: number | null;
  gut2: number;

  cr2: number | null;
  lc2: number | null;
  ia2: number | null;
  vif2: number;

  total2: number; // gerado: gut2 + vif2

  custo_do_risco2_valor: number | null;
  lucro_cessante2_valor: number | null;
  investimento_em_acao2_valor: number | null;

  // Bloco 6 — Tratamento dos Riscos Residuais
  acoes_adicionais: string | null;
  monitoramento_metodo2: string | null;
  monitoramento_frequencia2: MonitoramentoFrequencia | null;

  // Bloco 7 — Avaliação das Oportunidades
  v: number | null;
  i: number | null;
  c: number | null;
  vic: number; // gerado: v × i × c — SIGN quando >= 81

  // Bloco 8 — Tratamento das Oportunidades
  acoes_captacao: string | null;

  // Bloco 9 — Avaliação da Eficácia
  avaliacao_eficacia: EficaciaAvaliacao | null;
  eficacia_observacao: string | null;

  stage: ItemStage;
  /** Rastreabilidade: quem revisou/atualizou por último (usuário atual) e quando. */
  revisado_por: string | null;
  revisado_em: string | null;
  created_at: string;
  updated_at: string;
}

export type Action = {
  id: string;
  org_id: string;
  item_id: string;
  descricao: string;
  responsavel: string | null;
  prazo: string | null;
  status: ActionStatus;
  created_at: string;
}

export type Revision = {
  id: string;
  org_id: string;
  process_id: string;
  rev: number;
  data: string;
  descricao: string | null;
  elaborador: string | null;
  verificador: string | null;
  aprovador: string | null;
  created_at: string;
}

/** Colunas calculadas pelo Postgres (GENERATED ALWAYS) — nunca são gravadas. */
export type GeneratedItemColumn =
  | "gut"
  | "vif"
  | "total"
  | "gut2"
  | "vif2"
  | "total2"
  | "vic";

/** Tabela simples de cadastro no formato do supabase-js. */
type SimpleTable<T> = {
  Row: T;
  Insert: Omit<T, "id" | "created_at"> & Partial<Pick<T, Extract<keyof T, "id" | "created_at">>>;
  Update: Partial<T>;
  Relationships: [];
};

type Row<T> = T;
type Insert<T, Optional extends keyof T = never> = Omit<
  T,
  "id" | "created_at" | Optional
> &
  Partial<Pick<T, Extract<keyof T, "id" | "created_at"> | Optional>>;

export interface Database {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      organizations: {
        Row: Row<Organization>;
        Insert: Insert<Organization, "plano">;
        Update: Partial<Organization>;
        Relationships: [];
      };
      memberships: {
        Row: Row<Membership>;
        Insert: Insert<Membership, "role" | "nome" | "email">;
        Update: Partial<Membership>;
        Relationships: [];
      };
      processes: {
        Row: Row<Process>;
        Insert: Insert<
          Process,
          | "rev"
          | "registro"
          | "data_atualizacao"
          | "area_id"
          | "cargo"
          | "email"
          | "celular"
          | "data_inicio_gestao"
        >;
        Update: Partial<Process>;
        Relationships: [];
      };
      risk_items: {
        Row: Row<RiskItem>;
        Insert: Omit<
          RiskItem,
          "id" | "created_at" | "updated_at" | "seq" | GeneratedItemColumn
        > &
          Partial<Pick<RiskItem, "id" | "seq">>;
        Update: Partial<Omit<RiskItem, "seq" | GeneratedItemColumn>>;
        Relationships: [];
      };
      actions: {
        Row: Row<Action>;
        Insert: Insert<Action, "status">;
        Update: Partial<Action>;
        Relationships: [];
      };
      revisions: {
        Row: Row<Revision>;
        Insert: Insert<Revision, "data">;
        Update: Partial<Revision>;
        Relationships: [];
      };
      areas: SimpleTable<Area>;
      partes_interessadas: SimpleTable<ParteInteressada>;
      necessidades: SimpleTable<Necessidade>;
      requisitos: SimpleTable<Requisito>;
      fatores: SimpleTable<Fator>;
      catalogo: SimpleTable<CatalogoItem>;
      efeitos: SimpleTable<Efeito>;
      responsaveis: SimpleTable<Responsavel>;
      criteria_overrides: {
        Row: CriteriaOverride;
        Insert: Omit<CriteriaOverride, "id" | "updated_at">;
        Update: Partial<CriteriaOverride>;
        Relationships: [];
      };
      user_preferences: {
        Row: UserPreferences;
        Insert: Omit<UserPreferences, "id" | "updated_at">;
        Update: Partial<UserPreferences>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: {
      item_kind: ItemKind;
      significance: Significance;
      risk_treatment_option: RiskTreatmentOption;
      item_stage: ItemStage;
      org_role: OrgRole;
      action_status: ActionStatus;
      origem_tipo: OrigemTipo;
      eficacia_avaliacao: EficaciaAvaliacao;
      monitoramento_frequencia: MonitoramentoFrequencia;
      requisito_tipo: RequisitoTipo;
    };
  };
}
