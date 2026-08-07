// Loja de dados em memória para o modo "somente front-end".
// Ativada quando NÃO há credenciais do Supabase configuradas.
// Os dados são reiniciados a cada reinício do servidor de dev.

import type {
  Action,
  Membership,
  Organization,
  Process,
  Revision,
  RiskItem,
} from "@/lib/types/database";

export const isMockMode = !process.env.NEXT_PUBLIC_SUPABASE_URL;

export const MOCK_USER = {
  id: "00000000-0000-0000-0000-000000000001",
  email: "demo@auditoria.app",
};

const ORG_ID = "10000000-0000-0000-0000-000000000001";
const P1 = "20000000-0000-0000-0000-000000000001";
const P2 = "20000000-0000-0000-0000-000000000002";

const mul = (a: number, b: number, c: number) => a * b * c;

/**
 * IDs determinísticos para os dados semeados.
 *
 * O store vive na memória do processo. Em produção o Next atende as rotas com
 * vários workers, cada um com o seu próprio store — com IDs aleatórios, o link
 * gerado por um worker não existiria no outro. IDs fixos mantêm os fixtures
 * coerentes entre workers e estáveis entre reinícios.
 */
const fixedId = (prefix: number, n: number) =>
  `${String(prefix).repeat(8)}-0000-0000-0000-${String(n).padStart(12, "0")}`;

interface Tables {
  organizations: Organization[];
  memberships: Membership[];
  processes: Process[];
  risk_items: RiskItem[];
  actions: Action[];
  revisions: Revision[];
}

function seed(): Tables {
  const now = new Date().toISOString();

  const organizations: Organization[] = [
    {
      id: ORG_ID,
      nome: "Construtora Exemplo Ltda.",
      sgi: "ISO 9001 / 14001 / 45001",
      setor: "Qualidade / SGI",
      plano: "profissional",
      created_at: now,
    },
  ];

  const memberships: Membership[] = [
    {
      id: "30000000-0000-0000-0000-000000000001",
      org_id: ORG_ID,
      user_id: MOCK_USER.id,
      nome: "Gabriel (Demo)",
      role: "ADMIN",
      created_at: now,
    },
  ];

  const processes: Process[] = [
    {
      id: P1,
      org_id: ORG_ID,
      nome: "Gestão de Provedores Externos",
      responsavel: "Coord. de Suprimentos",
      descricao:
        "Contratação, pagamento e monitoramento de provedores externos. Contém as linhas de exemplo da planilha modelo.",
      registro: "FR-SGI-001",
      rev: 2,
      data_atualizacao: now.slice(0, 10),
      created_at: now,
    },
    {
      id: P2,
      org_id: ORG_ID,
      nome: "Produção / Execução de Obra",
      responsavel: "Eng. Responsável",
      descricao: "Atividades de execução em canteiro de obras.",
      registro: "FR-SGI-002",
      rev: 0,
      data_atualizacao: now.slice(0, 10),
      created_at: now,
    },
  ];

  /**
   * Cria uma linha da matriz com todos os campos nulos e recalcula as colunas
   * geradas (gut/vif/total/…), do mesmo modo que o Postgres faria.
   */
  let itemSeq = 0;
  const base = (over: Partial<RiskItem>): RiskItem => {
    const row: RiskItem = {
      id: fixedId(4, ++itemSeq),
      org_id: ORG_ID,
      process_id: P1,
      item_num: null,
      partes_interessadas: null,
      necessidades: null,
      fator_questao: null,
      origem: null,
      kind: "RISCO",
      descricao: "",
      efeito: null,
      g: null,
      u: null,
      t: null,
      gut: 0,
      cr: null,
      lc: null,
      ia: null,
      vif: 0,
      total: 0,
      custo_do_risco_valor: null,
      lucro_cessante_valor: null,
      investimento_em_acao_valor: null,
      treatment_option: null,
      acoes_prevencao: null,
      acoes_mitigacao: null,
      g2: null,
      u2: null,
      t2: null,
      gut2: 0,
      cr2: null,
      lc2: null,
      ia2: null,
      vif2: 0,
      total2: 0,
      custo_do_risco2_valor: null,
      lucro_cessante2_valor: null,
      investimento_em_acao2_valor: null,
      acoes_adicionais: null,
      v: null,
      i: null,
      c: null,
      vic: 0,
      acoes_captacao: null,
      avaliacao_eficacia: null,
      eficacia_observacao: null,
      stage: "IDENTIFICACAO",
      created_at: now,
      updated_at: now,
      ...over,
    };
    row.gut = mul(row.g ?? 0, row.u ?? 0, row.t ?? 0);
    row.vif = mul(row.cr ?? 0, row.lc ?? 0, row.ia ?? 0);
    row.total = row.gut + row.vif;
    row.gut2 = mul(row.g2 ?? 0, row.u2 ?? 0, row.t2 ?? 0);
    row.vif2 = mul(row.cr2 ?? 0, row.lc2 ?? 0, row.ia2 ?? 0);
    row.total2 = row.gut2 + row.vif2;
    row.vic = mul(row.v ?? 0, row.i ?? 0, row.c ?? 0);
    return row;
  };

  // Itens 1 a 4 reproduzem as linhas de exemplo da planilha modelo FRXXXX,
  // servindo de referência viva para conferir os cálculos do sistema.
  const risk_items: RiskItem[] = [
    base({
      process_id: P1,
      item_num: 1,
      kind: "RISCO",
      partes_interessadas: "Provedor Externo",
      necessidades: "Receber fatura no prazo",
      fator_questao: "Falta de pagamento da fatura",
      origem: "E",
      descricao: "Atraso na entrega do Serviço",
      efeito: "Desequilíbrio financeiro do contrato e/ou do fluxo de caixa",
      g: 5,
      u: 5,
      t: 5,
      cr: 5,
      lc: 5,
      ia: 5,
      treatment_option: "ER",
      acoes_prevencao:
        "Garantir/reservar recursos via dotação orçamentária específica para pagamento de provedores externos.",
      acoes_mitigacao:
        "Transferir recursos de outras fontes para pagamento de provedores externos.",
      g2: 5,
      u2: 5,
      t2: 2,
      cr2: 5,
      lc2: 2,
      ia2: 2,
      acoes_adicionais: "NA",
      stage: "REAVALIACAO",
    }),
    base({
      process_id: P1,
      item_num: 2,
      kind: "RISCO",
      partes_interessadas: "Provedor Externo",
      necessidades: "Atender Requisitos Legais e Normativos",
      fator_questao: "Não atendimento a requisitos legais",
      origem: "E",
      descricao: "Autuação por parte dos órgãos Fiscalizadores",
      efeito: "Interrupção das atividades; fechamento da empresa; multas; etc.",
      g: 5,
      u: 5,
      t: 5,
      cr: 5,
      lc: 3,
      ia: 3,
      treatment_option: "CR",
      acoes_prevencao:
        "Realização de inspeções e/ou auditorias periódicas no provedor externo.",
      acoes_mitigacao:
        "Retenção de pagamento da fatura do provedor externo, até regularização do descumprimento legal.",
      g2: 3,
      u2: 3,
      t2: 3,
      cr2: 3,
      lc2: 3,
      ia2: 3,
      acoes_adicionais: "NA",
      stage: "REAVALIACAO",
    }),
    base({
      process_id: P1,
      item_num: 3,
      kind: "OPORTUNIDADE",
      partes_interessadas: "Concorrentes",
      necessidades: "Concorrência ética e justa",
      fator_questao: "Falência de Concorrente",
      origem: "E",
      descricao: "Captação de novos clientes",
      efeito: "Aumento da carteira de clientes e do faturamento da Organização",
      v: 3,
      i: 9,
      c: 3,
      acoes_captacao: "Aumentar ações de marketing",
      stage: "TRATAMENTO",
    }),
    base({
      process_id: P1,
      item_num: 4,
      kind: "OPORTUNIDADE",
      partes_interessadas: "Sócios",
      necessidades: "Redução de custos operacionais",
      fator_questao: "Uso de energias renováveis",
      origem: "I",
      descricao: "Aquisição de energia mais barata",
      efeito: "Redução de custos com energia elétrica",
      v: 3,
      i: 9,
      c: 1,
      acoes_captacao:
        "Instalação de sistema fotovoltaico de geração de energia e/ou compra de energia do Mercado Livre de Energia",
      stage: "TRATAMENTO",
    }),
    base({
      process_id: P2,
      item_num: 1,
      kind: "RISCO",
      partes_interessadas: "Colaboradores, CIPA, clientes",
      necessidades: "Ambiente de trabalho seguro e saudável",
      fator_questao: "Trabalho em altura sem proteção coletiva adequada",
      origem: "I",
      descricao: "Queda de trabalhador em trabalho em altura",
      efeito: "Lesão grave ou fatal; paralisação das atividades",
      g: 5,
      u: 5,
      t: 4,
      cr: 2,
      lc: 3,
      ia: 1,
      custo_do_risco_valor: 850_000,
      lucro_cessante_valor: 35,
      investimento_em_acao_valor: 8_000,
      treatment_option: "MP",
      acoes_prevencao:
        "Instalação de guarda-corpo e linha de vida; treinamento NR-35 para todos os envolvidos.",
      acoes_mitigacao: "Plano de resgate em altura e brigada de primeiros socorros.",
      g2: 2,
      u2: 2,
      t2: 1,
      cr2: 2,
      lc2: 1,
      ia2: 1,
      acoes_adicionais: "NA",
      avaliacao_eficacia: "EFICAZ",
      eficacia_observacao:
        "Sem acidentes registrados nos 6 meses seguintes à implantação das ações.",
      stage: "EFICACIA",
    }),
    base({
      process_id: P2,
      item_num: 2,
      kind: "RISCO",
      partes_interessadas: "Clientes",
      necessidades: "Receber o serviço no prazo contratado",
      fator_questao: "Dependência de fornecedor único",
      origem: "E",
      descricao: "Ruptura de fornecimento de insumo crítico",
      efeito: "Atraso na entrega, multas contratuais e variação de preço",
      g: 4,
      u: 3,
      t: 4,
      cr: 1,
      lc: 3,
      ia: 2,
      treatment_option: "CR",
      acoes_prevencao: "Homologar ao menos dois fornecedores alternativos por insumo crítico.",
      stage: "TRATAMENTO",
    }),
  ];

  const today = new Date();
  const addDays = (d: number) => {
    const x = new Date(today);
    x.setDate(x.getDate() + d);
    return x.toISOString().slice(0, 10);
  };

  const actions: Action[] = [
    {
      id: fixedId(5, 1),
      org_id: ORG_ID,
      item_id: risk_items[1].id,
      descricao: "Fechar contrato de fornecimento com lead time garantido",
      responsavel: "Compras",
      prazo: addDays(-3),
      status: "EM_ANDAMENTO",
      created_at: now,
    },
    {
      id: fixedId(5, 2),
      org_id: ORG_ID,
      item_id: risk_items[2].id,
      descricao: "Contratar empresa licenciada para resíduos",
      responsavel: "SGI",
      prazo: addDays(10),
      status: "PENDENTE",
      created_at: now,
    },
    {
      id: fixedId(5, 3),
      org_id: ORG_ID,
      item_id: risk_items[0].id,
      descricao: "Renovar treinamento NR-35",
      responsavel: "SESMT",
      prazo: addDays(25),
      status: "PENDENTE",
      created_at: now,
    },
  ];

  const revisions: Revision[] = [
    {
      id: fixedId(6, 1),
      org_id: ORG_ID,
      process_id: P1,
      rev: 0,
      data: now.slice(0, 10),
      descricao: "Emissão inicial",
      elaborador: "Ana (Qualidade)",
      verificador: "Carlos (SGI)",
      aprovador: "Diretor de Operações",
      created_at: now,
    },
    {
      id: fixedId(6, 2),
      org_id: ORG_ID,
      process_id: P1,
      rev: 1,
      data: now.slice(0, 10),
      descricao: "Inclusão de riscos de trabalho em altura",
      elaborador: "Ana (Qualidade)",
      verificador: "Carlos (SGI)",
      aprovador: "Diretor de Operações",
      created_at: now,
    },
    {
      id: fixedId(6, 3),
      org_id: ORG_ID,
      process_id: P1,
      rev: 2,
      data: now.slice(0, 10),
      descricao: "Reavaliação após tratamento",
      elaborador: "Ana (Qualidade)",
      verificador: "Carlos (SGI)",
      aprovador: "Diretor de Operações",
      created_at: now,
    },
  ];

  return { organizations, memberships, processes, risk_items, actions, revisions };
}

// Singleton — sobrevive ao hot-reload em dev.
const globalForStore = globalThis as unknown as { __mockStore?: Tables };
export const store: Tables = globalForStore.__mockStore ?? seed();
if (!globalForStore.__mockStore) globalForStore.__mockStore = store;

export type TableName = keyof Tables;
