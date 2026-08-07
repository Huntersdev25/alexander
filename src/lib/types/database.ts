// Tipos do banco — espelham supabase/migrations/0001_init.sql.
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
  role: OrgRole;
  created_at: string;
}

export type Process = {
  id: string;
  org_id: string;
  nome: string;
  responsavel: string | null;
  descricao: string | null;
  registro: string | null;
  rev: number;
  data_atualizacao: string | null;
  created_at: string;
}

export type RiskItem = {
  id: string;
  org_id: string;
  process_id: string;
  item_num: number | null;

  // Bloco 1 — Contexto Organizacional
  partes_interessadas: string | null;
  necessidades: string | null;
  fator_questao: string | null;
  origem: OrigemTipo | null;

  // Bloco 2 — Identificação dos Riscos e Oportunidades
  kind: ItemKind;
  descricao: string;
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
        Insert: Insert<Membership, "role" | "nome">;
        Update: Partial<Membership>;
        Relationships: [];
      };
      processes: {
        Row: Row<Process>;
        Insert: Insert<Process, "rev" | "registro" | "data_atualizacao">;
        Update: Partial<Process>;
        Relationships: [];
      };
      risk_items: {
        Row: Row<RiskItem>;
        Insert: Omit<RiskItem, "id" | "created_at" | "updated_at" | GeneratedItemColumn> &
          Partial<Pick<RiskItem, "id">>;
        Update: Partial<Omit<RiskItem, GeneratedItemColumn>>;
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
    };
  };
}
