// Definição declarativa do módulo CADASTRO ("Análise da Ferramenta de Gestão
// de Risco"). Cada cadastro descreve sua tabela, seus campos e seus vínculos;
// telas e ações do módulo são genéricas sobre estas definições.
// Arquivo puro (sem dependências de servidor): usado também no cliente.

import type { ItemKind } from "@/lib/types/database";

export type CadastroSlug =
  | "areas"
  | "processos"
  | "partes-interessadas"
  | "necessidades"
  | "fatores"
  | "riscos"
  | "efeitos-risco"
  | "oportunidades"
  | "efeitos-oportunidade"
  | "responsaveis";

export type CadastroTable =
  | "areas"
  | "processes"
  | "partes_interessadas"
  | "necessidades"
  | "fatores"
  | "catalogo"
  | "efeitos"
  | "responsaveis";

export type FieldKind =
  | "text"
  | "textarea"
  | "email"
  | "tel"
  | "date"
  | "origem"
  | "simnao"
  | "ref";

export interface FieldDef {
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  placeholder?: string;
  help?: string;
  /** Para kind "ref": cadastro de onde vêm as opções. */
  ref?: CadastroSlug;
  /** Ocupa a linha inteira no formulário. */
  wide?: boolean;
}

export interface CadastroDef {
  slug: CadastroSlug;
  table: CadastroTable;
  /** Rótulo no menu. */
  label: string;
  /** Título da tela. */
  titulo: string;
  /** "a área", "o processo"… — usado em mensagens. */
  singular: string;
  intro: string;
  fields: FieldDef[];
  /** Coluna que identifica o registro em listas e selects. */
  titleField: string;
  /** Valores fixos gravados junto (ex.: kind do catálogo). */
  fixed?: { kind: ItemKind };
  notas?: string[];
}

const NOTA_EMAIL = (quem: string) =>
  `O e-mail ${quem} será utilizado para enviar mensagens de alerta sobre pendências em relação aos prazos de implementação de ações, bem como sobre a comunicação de novas ações registradas em seu nome.`;

export const CADASTROS: CadastroDef[] = [
  {
    slug: "areas",
    table: "areas",
    label: "Área",
    titulo: "Cadastro de Área",
    singular: "a área",
    intro: "Áreas da Organização às quais os processos estão vinculados.",
    titleField: "nome",
    fields: [
      { name: "nome", label: "Área", kind: "text", required: true, placeholder: "Ex.: Administrativa; Produção" },
      { name: "descricao", label: "Descrição da Área", kind: "textarea", wide: true, placeholder: "Breve descrição das atividades e responsabilidades da área" },
      { name: "gestor", label: "Gestor", kind: "text", placeholder: "Nome do gestor da área" },
      { name: "cargo", label: "Cargo/Função", kind: "text", placeholder: "Cargo/função do gestor" },
      { name: "email", label: "E-mail", kind: "email", placeholder: "gestor@empresa.com.br" },
      { name: "celular", label: "Celular", kind: "tel", placeholder: "(00) 00000-0000" },
      { name: "data_inicio_gestao", label: "Data de Início da Gestão", kind: "date", help: "Data a partir da qual o gestor assumiu a área." },
    ],
    notas: [NOTA_EMAIL("do Gestor da Área")],
  },
  {
    slug: "processos",
    table: "processes",
    label: "Processo",
    titulo: "Cadastro de Processo",
    singular: "o processo",
    intro: "Processos nos quais serão identificados e avaliados os riscos e oportunidades.",
    titleField: "nome",
    fields: [
      { name: "area_id", label: "Área", kind: "ref", ref: "areas", required: true },
      { name: "nome", label: "Processo", kind: "text", required: true, placeholder: "Ex.: Recursos Humanos; Suprimentos; Compras; Almoxarifado" },
      { name: "descricao", label: "Descrição do Processo", kind: "textarea", wide: true, placeholder: "Breve descrição das atividades e responsabilidades do processo" },
      { name: "responsavel", label: "Responsável", kind: "text", placeholder: "Nome do responsável pelo processo" },
      { name: "cargo", label: "Cargo/Função", kind: "text", placeholder: "Cargo/função do responsável" },
      { name: "email", label: "E-mail", kind: "email", placeholder: "responsavel@empresa.com.br" },
      { name: "celular", label: "Celular", kind: "tel", placeholder: "(00) 00000-0000" },
      { name: "data_inicio_gestao", label: "Data de Início da Gestão", kind: "date", help: "Data a partir da qual o responsável assumiu o processo." },
    ],
    notas: [
      "A rastreabilidade é feita pelo número do risco/oportunidade, gerado automaticamente ao salvar cada item da matriz.",
      NOTA_EMAIL("do Responsável pelo Processo"),
    ],
  },
  {
    slug: "partes-interessadas",
    table: "partes_interessadas",
    label: "Partes Interessadas",
    titulo: "Cadastro de Partes Interessadas",
    singular: "a parte interessada",
    intro:
      "Parte interessada é a “pessoa ou organização que pode afetar, ser afetada ou se perceber afetada por uma decisão ou atividade da Organização”.",
    titleField: "nome",
    fields: [
      { name: "nome", label: "Parte Interessada", kind: "text", required: true, placeholder: "Ex.: Clientes; Acionistas; Colaboradores; Órgãos Governamentais; Sociedade Civil" },
      { name: "descricao", label: "Descrição da Parte Interessada", kind: "textarea", wide: true },
    ],
  },
  {
    slug: "necessidades",
    table: "necessidades",
    label: "Necessidades e Expectativas",
    titulo: "Cadastro de Necessidades e Expectativas",
    singular: "a necessidade/expectativa",
    intro:
      "O que a parte interessada espera da Organização — e o que a Organização espera da parte interessada.",
    titleField: "descricao",
    fields: [
      { name: "parte_id", label: "Parte Interessada", kind: "ref", ref: "partes-interessadas", required: true },
      { name: "descricao", label: "Necessidades e Expectativas", kind: "textarea", required: true, wide: true },
      { name: "requisitos_vinculados", label: "Requisitos Vinculados", kind: "simnao", help: "Se SIM, cadastre os requisitos legais e normativos um a um após salvar." },
    ],
  },
  {
    slug: "fatores",
    table: "fatores",
    label: "Fator/Questão",
    titulo: "Cadastro de Fator/Questão",
    singular: "o fator/questão",
    intro:
      "Fator ligado à necessidade/expectativa que pode levar a um risco ou a uma oportunidade — não é o risco ou a oportunidade em si.",
    titleField: "descricao",
    fields: [
      { name: "necessidade_id", label: "Necessidade/Expectativa", kind: "ref", ref: "necessidades", required: true },
      { name: "descricao", label: "Fator/Questão", kind: "textarea", required: true, wide: true, placeholder: "Ex.: Falta de pagamento da fatura ao provedor externo; descumprimento de requisitos legais" },
      { name: "origem", label: "Origem", kind: "origem", required: true },
    ],
  },
  {
    slug: "riscos",
    table: "catalogo",
    label: "Risco",
    titulo: "Cadastro de Risco",
    singular: "o risco",
    intro: "Riscos gerados a partir dos fatores/questões.",
    titleField: "nome",
    fixed: { kind: "RISCO" },
    fields: [
      { name: "nome", label: "Risco", kind: "text", required: true, placeholder: "Ex.: Multas Contratuais; Sanções administrativas; Ruptura unilateral de contrato" },
      { name: "descricao", label: "Descrição do Risco", kind: "textarea", wide: true },
    ],
  },
  {
    slug: "efeitos-risco",
    table: "efeitos",
    label: "Efeito (Risco)",
    titulo: "Cadastro de Efeito — Riscos",
    singular: "o efeito",
    intro:
      "Consequências sobre o Sistema de Gestão, os Processos e os Negócios da Organização a partir dos riscos identificados.",
    titleField: "descricao",
    fixed: { kind: "RISCO" },
    fields: [{ name: "descricao", label: "Efeito", kind: "textarea", required: true, wide: true }],
  },
  {
    slug: "oportunidades",
    table: "catalogo",
    label: "Oportunidade",
    titulo: "Cadastro de Oportunidades",
    singular: "a oportunidade",
    intro: "Oportunidades geradas a partir dos fatores/questões.",
    titleField: "nome",
    fixed: { kind: "OPORTUNIDADE" },
    fields: [
      { name: "nome", label: "Oportunidade", kind: "text", required: true, placeholder: "Ex.: Conquista de novos clientes; Aquisição de equipamentos menos poluentes" },
      { name: "descricao", label: "Descrição da Oportunidade", kind: "textarea", wide: true },
    ],
  },
  {
    slug: "efeitos-oportunidade",
    table: "efeitos",
    label: "Efeito (Oportunidade)",
    titulo: "Cadastro de Efeito — Oportunidades",
    singular: "o efeito",
    intro:
      "Consequências sobre o Sistema de Gestão, os Processos e os Negócios da Organização a partir das oportunidades identificadas.",
    titleField: "descricao",
    fixed: { kind: "OPORTUNIDADE" },
    fields: [{ name: "descricao", label: "Efeito", kind: "textarea", required: true, wide: true }],
  },
  {
    slug: "responsaveis",
    table: "responsaveis",
    label: "Responsável",
    titulo: "Cadastro de Responsável",
    singular: "o responsável",
    intro: "Responsáveis pelos riscos e oportunidades.",
    titleField: "nome",
    fields: [
      { name: "nome", label: "Responsável", kind: "text", required: true },
      { name: "cargo", label: "Cargo/Função", kind: "text" },
    ],
    notas: [
      "Todos os Gestores de Área e Responsáveis por Processo cadastrados aparecem automaticamente nesta lista, sem inclusão manual.",
    ],
  },
];

export function getCadastroDef(slug: string): CadastroDef | undefined {
  return CADASTROS.find((d) => d.slug === slug);
}
