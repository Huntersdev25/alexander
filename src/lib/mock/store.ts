// Loja de dados em memória para o modo "somente front-end".
// Ativada quando NÃO há credenciais do Supabase configuradas.
// Os dados são reiniciados a cada reinício do servidor de dev.

import type {
  Action,
  Area,
  CatalogoItem,
  CriteriaOverride,
  Efeito,
  Fator,
  ItemKind,
  Membership,
  Necessidade,
  Organization,
  OrigemTipo,
  ParteInteressada,
  Process,
  Requisito,
  Responsavel,
  Revision,
  RiskItem,
  UserPreferences,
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
  areas: Area[];
  processes: Process[];
  partes_interessadas: ParteInteressada[];
  necessidades: Necessidade[];
  requisitos: Requisito[];
  fatores: Fator[];
  catalogo: CatalogoItem[];
  efeitos: Efeito[];
  responsaveis: Responsavel[];
  risk_items: RiskItem[];
  actions: Action[];
  revisions: Revision[];
  criteria_overrides: CriteriaOverride[];
  user_preferences: UserPreferences[];
}

function seed(): Tables {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const base0 = { org_id: ORG_ID, created_at: now };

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

  // Usuários simulados (sem login real): um administrador do sistema — quem
  // altera os parâmetros de avaliação — e um usuário comum do cliente.
  const memberships: Membership[] = [
    {
      id: "30000000-0000-0000-0000-000000000001",
      org_id: ORG_ID,
      user_id: MOCK_USER.id,
      nome: "Gabriel (Administrador)",
      email: "admin@auditoria.app",
      role: "ADMIN",
      created_at: now,
    },
    {
      id: "30000000-0000-0000-0000-000000000002",
      org_id: ORG_ID,
      user_id: "00000000-0000-0000-0000-000000000002",
      nome: "Ana Souza (Qualidade)",
      email: "ana@construtoraexemplo.com.br",
      role: "ELABORADOR",
      created_at: now,
    },
  ];

  // --- Cadastro de Área -----------------------------------------------------
  const A1 = fixedId(7, 1);
  const A2 = fixedId(7, 2);
  const areas: Area[] = [
    {
      ...base0,
      id: A1,
      nome: "Administrativa",
      descricao: "Suprimentos, financeiro e contratos com provedores externos.",
      gestor: "Marcos Lima",
      cargo: "Gerente Administrativo",
      email: "marcos.lima@construtoraexemplo.com.br",
      celular: "(11) 98888-1001",
      data_inicio_gestao: "2024-03-01",
    },
    {
      ...base0,
      id: A2,
      nome: "Produção",
      descricao: "Execução das obras e serviços em canteiro.",
      gestor: "Patrícia Rocha",
      cargo: "Gerente de Produção",
      email: "patricia.rocha@construtoraexemplo.com.br",
      celular: "(11) 98888-1002",
      data_inicio_gestao: "2023-08-15",
    },
  ];

  // --- Cadastro de Processo -------------------------------------------------
  const processes: Process[] = [
    {
      ...base0,
      id: P1,
      area_id: A1,
      nome: "Gestão de Provedores Externos",
      responsavel: "Carla Mendes",
      cargo: "Coordenadora de Suprimentos",
      email: "carla.mendes@construtoraexemplo.com.br",
      celular: "(11) 97777-2001",
      data_inicio_gestao: "2025-01-10",
      descricao:
        "Contratação, pagamento e monitoramento de provedores externos. Contém as linhas de exemplo da planilha modelo.",
      registro: "FR-SGI-001",
      rev: 2,
      data_atualizacao: today,
    },
    {
      ...base0,
      id: P2,
      area_id: A2,
      nome: "Produção / Execução de Obra",
      responsavel: "Eng. Roberto Alves",
      cargo: "Engenheiro Responsável",
      email: "roberto.alves@construtoraexemplo.com.br",
      celular: "(11) 97777-2002",
      data_inicio_gestao: "2024-06-01",
      descricao: "Atividades de execução em canteiro de obras.",
      registro: "FR-SGI-002",
      rev: 0,
      data_atualizacao: today,
    },
  ];

  // --- Partes Interessadas → Necessidades → Fatores -------------------------
  let pSeq = 0;
  let nSeq = 0;
  let fSeq = 0;
  const partes_interessadas: ParteInteressada[] = [];
  const necessidades: Necessidade[] = [];
  const fatores: Fator[] = [];
  const parte = (nome: string, descricao: string) => {
    const row = { ...base0, id: fixedId(8, ++pSeq), nome, descricao };
    partes_interessadas.push(row);
    return row.id;
  };
  const necessidade = (parte_id: string, descricao: string, requisitos = false) => {
    const row = {
      ...base0,
      id: fixedId(9, ++nSeq),
      parte_id,
      descricao,
      requisitos_vinculados: requisitos,
    };
    necessidades.push(row);
    return row.id;
  };
  const fator = (necessidade_id: string, descricao: string, origem: OrigemTipo) => {
    const row = { ...base0, id: fixedId(1, 100 + ++fSeq), necessidade_id, descricao, origem };
    fatores.push(row);
    return row.id;
  };

  const PI_PROV = parte("Provedor Externo", "Fornecedores de materiais e prestadores de serviço contratados.");
  const PI_CONC = parte("Concorrentes", "Empresas que disputam o mesmo mercado.");
  const PI_SOC = parte("Sócios", "Acionistas e sócios da Organização.");
  const PI_COL = parte("Colaboradores", "Empregados próprios e terceiros que atuam nas obras.");
  const PI_CLI = parte("Clientes", "Contratantes das obras e serviços.");

  const N_FATURA = necessidade(PI_PROV, "Receber fatura no prazo");
  const N_LEGAIS = necessidade(PI_PROV, "Atender Requisitos Legais e Normativos", true);
  const N_ETICA = necessidade(PI_CONC, "Concorrência ética e justa");
  const N_CUSTOS = necessidade(PI_SOC, "Redução de custos operacionais");
  const N_SEGURO = necessidade(PI_COL, "Ambiente de trabalho seguro e saudável", true);
  const N_PRAZO = necessidade(PI_CLI, "Receber o serviço no prazo contratado");

  const F_PGTO = fator(N_FATURA, "Falta de pagamento da fatura", "E");
  const F_LEGAL = fator(N_LEGAIS, "Não atendimento a requisitos legais", "E");
  const F_FALENCIA = fator(N_ETICA, "Falência de Concorrente", "E");
  const F_RENOV = fator(N_CUSTOS, "Uso de energias renováveis", "I");
  const F_ALTURA = fator(N_SEGURO, "Trabalho em altura sem proteção coletiva adequada", "I");
  const F_UNICO = fator(N_PRAZO, "Dependência de fornecedor único", "E");

  const requisitos: Requisito[] = [
    { ...base0, id: fixedId(1, 201), necessidade_id: N_LEGAIS, tipo: "LEGAL", descricao: "Lei 14.133/2021 — Licitações e Contratos" },
    { ...base0, id: fixedId(1, 202), necessidade_id: N_LEGAIS, tipo: "NORMATIVO", descricao: "ISO 9001:2015 — 8.4 Controle de processos, produtos e serviços providos externamente" },
    { ...base0, id: fixedId(1, 203), necessidade_id: N_SEGURO, tipo: "LEGAL", descricao: "NR-35 — Trabalho em Altura" },
    { ...base0, id: fixedId(1, 204), necessidade_id: N_SEGURO, tipo: "NORMATIVO", descricao: "ISO 45001:2018 — 8.1.2 Eliminar perigos e reduzir riscos de SSO" },
  ];

  // --- Catálogo de Riscos / Oportunidades e Efeitos -------------------------
  let cSeq = 0;
  let eSeq = 0;
  const catalogo: CatalogoItem[] = [];
  const efeitos: Efeito[] = [];
  const cat = (kind: ItemKind, nome: string, descricao: string) => {
    const row = { ...base0, id: fixedId(1, 300 + ++cSeq), kind, nome, descricao };
    catalogo.push(row);
    return row;
  };
  const efe = (kind: ItemKind, descricao: string) => {
    const row = { ...base0, id: fixedId(1, 400 + ++eSeq), kind, descricao };
    efeitos.push(row);
    return row;
  };

  const C_ATRASO = cat("RISCO", "Atraso na entrega do Serviço", "Provedor interrompe ou atrasa o serviço por falta de pagamento das faturas.");
  const C_AUTUACAO = cat("RISCO", "Autuação por parte dos órgãos Fiscalizadores", "Sanções administrativas aplicadas pelos órgãos fiscalizadores por descumprimento legal do provedor.");
  const C_QUEDA = cat("RISCO", "Queda de trabalhador em trabalho em altura", "Queda de colaborador durante atividades acima de 2 m sem proteção coletiva adequada.");
  const C_RUPTURA = cat("RISCO", "Ruptura de fornecimento de insumo crítico", "Falta de insumo crítico por dependência de um único fornecedor.");
  cat("RISCO", "Multas Contratuais", "Penalidades financeiras previstas em contrato por descumprimento de cláusulas.");
  const C_CLIENTES = cat("OPORTUNIDADE", "Captação de novos clientes", "Absorver clientes de concorrentes que deixaram o mercado.");
  const C_ENERGIA = cat("OPORTUNIDADE", "Aquisição de energia mais barata", "Reduzir o custo de energia com geração própria ou mercado livre.");

  const E_DESEQ = efe("RISCO", "Desequilíbrio financeiro do contrato e/ou do fluxo de caixa");
  const E_INTERR = efe("RISCO", "Interrupção das atividades; fechamento da empresa; multas; etc.");
  const E_LESAO = efe("RISCO", "Lesão grave ou fatal; paralisação das atividades");
  const E_ATRASO = efe("RISCO", "Atraso na entrega, multas contratuais e variação de preço");
  const E_CARTEIRA = efe("OPORTUNIDADE", "Aumento da carteira de clientes e do faturamento da Organização");
  const E_CUSTO = efe("OPORTUNIDADE", "Redução de custos com energia elétrica");

  const responsaveis: Responsavel[] = [
    { ...base0, id: fixedId(1, 501), nome: "Luiz Ferreira", cargo: "Técnico de Segurança do Trabalho" },
  ];

  /**
   * Cria uma linha da matriz com todos os campos nulos e recalcula as colunas
   * geradas (gut/vif/total/…), do mesmo modo que o Postgres faria.
   */
  let itemSeq = 0;
  const seqByKind: Record<ItemKind, number> = { RISCO: 0, OPORTUNIDADE: 0 };
  const base = (over: Partial<RiskItem>): RiskItem => {
    const kind = over.kind ?? "RISCO";
    const row: RiskItem = {
      id: fixedId(4, ++itemSeq),
      org_id: ORG_ID,
      process_id: P1,
      area_id: A1,
      item_num: null,
      seq: ++seqByKind[kind],
      parte_id: null,
      necessidade_id: null,
      fator_id: null,
      catalogo_id: null,
      efeito_id: null,
      partes_interessadas: null,
      necessidades: null,
      fator_questao: null,
      origem: null,
      kind,
      descricao: "",
      descricao_detalhe: null,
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
      monitoramento_metodo: null,
      monitoramento_frequencia: null,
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
      monitoramento_metodo2: null,
      monitoramento_frequencia2: null,
      v: null,
      i: null,
      c: null,
      vic: 0,
      acoes_captacao: null,
      avaliacao_eficacia: null,
      eficacia_observacao: null,
      stage: "IDENTIFICACAO",
      revisado_por: "Ana Souza (Qualidade)",
      revisado_em: now,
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

  /** Vincula o item aos cadastros e copia os textos (retrato do cadastro). */
  const vinculo = (
    parteId: string,
    necId: string,
    fatorId: string,
    c: CatalogoItem,
    e: Efeito
  ): Partial<RiskItem> => {
    const f = fatores.find((x) => x.id === fatorId)!;
    return {
      parte_id: parteId,
      necessidade_id: necId,
      fator_id: fatorId,
      catalogo_id: c.id,
      efeito_id: e.id,
      partes_interessadas: partes_interessadas.find((x) => x.id === parteId)!.nome,
      necessidades: necessidades.find((x) => x.id === necId)!.descricao,
      fator_questao: f.descricao,
      origem: f.origem,
      descricao: c.nome,
      descricao_detalhe: c.descricao,
      efeito: e.descricao,
    };
  };

  // Itens 1 a 4 reproduzem as linhas de exemplo da planilha modelo FRXXXX,
  // servindo de referência viva para conferir os cálculos do sistema.
  const risk_items: RiskItem[] = [
    base({
      kind: "RISCO",
      ...vinculo(PI_PROV, N_FATURA, F_PGTO, C_ATRASO, E_DESEQ),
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
      monitoramento_metodo: "Relatório de contas a pagar x dotação orçamentária",
      monitoramento_frequencia: "MENSAL",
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
      kind: "RISCO",
      ...vinculo(PI_PROV, N_LEGAIS, F_LEGAL, C_AUTUACAO, E_INTERR),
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
      monitoramento_metodo: "Checklist de auditoria de provedores",
      monitoramento_frequencia: "TRIMESTRAL",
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
      kind: "OPORTUNIDADE",
      ...vinculo(PI_CONC, N_ETICA, F_FALENCIA, C_CLIENTES, E_CARTEIRA),
      v: 3,
      i: 9,
      c: 3,
      acoes_captacao: "Aumentar ações de marketing",
      monitoramento_metodo: "Indicador de novos contratos assinados",
      monitoramento_frequencia: "TRIMESTRAL",
      stage: "TRATAMENTO",
    }),
    base({
      kind: "OPORTUNIDADE",
      ...vinculo(PI_SOC, N_CUSTOS, F_RENOV, C_ENERGIA, E_CUSTO),
      v: 3,
      i: 9,
      c: 1,
      acoes_captacao:
        "Instalação de sistema fotovoltaico de geração de energia e/ou compra de energia do Mercado Livre de Energia",
      stage: "TRATAMENTO",
    }),
    base({
      process_id: P2,
      area_id: A2,
      kind: "RISCO",
      ...vinculo(PI_COL, N_SEGURO, F_ALTURA, C_QUEDA, E_LESAO),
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
      monitoramento_metodo: "Inspeção de segurança em campo (checklist NR-35)",
      monitoramento_frequencia: "MENSAL",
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
      area_id: A2,
      kind: "RISCO",
      ...vinculo(PI_CLI, N_PRAZO, F_UNICO, C_RUPTURA, E_ATRASO),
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

  const addDays = (d: number) => {
    const x = new Date();
    x.setDate(x.getDate() + d);
    return x.toISOString().slice(0, 10);
  };

  const actions: Action[] = [
    {
      id: fixedId(5, 1),
      org_id: ORG_ID,
      item_id: risk_items[5].id,
      descricao: "Fechar contrato de fornecimento com lead time garantido",
      responsavel: "Carla Mendes",
      prazo: addDays(-3),
      status: "EM_ANDAMENTO",
      created_at: now,
    },
    {
      id: fixedId(5, 2),
      org_id: ORG_ID,
      item_id: risk_items[1].id,
      descricao: "Auditar documentação legal dos provedores críticos",
      responsavel: "Marcos Lima",
      prazo: addDays(10),
      status: "PENDENTE",
      created_at: now,
    },
    {
      id: fixedId(5, 3),
      org_id: ORG_ID,
      item_id: risk_items[4].id,
      descricao: "Renovar treinamento NR-35",
      responsavel: "Luiz Ferreira",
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
      data: today,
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
      data: today,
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
      data: today,
      descricao: "Reavaliação após tratamento",
      elaborador: "Ana (Qualidade)",
      verificador: "Carlos (SGI)",
      aprovador: "Diretor de Operações",
      created_at: now,
    },
  ];

  return {
    organizations,
    memberships,
    areas,
    processes,
    partes_interessadas,
    necessidades,
    requisitos,
    fatores,
    catalogo,
    efeitos,
    responsaveis,
    risk_items,
    actions,
    revisions,
    criteria_overrides: [],
    user_preferences: [],
  };
}

// Singleton — sobrevive ao hot-reload em dev. A versão invalida o store em
// memória quando o formato das tabelas muda (hot-reload após atualização).
const STORE_VERSION = 3;
const globalForStore = globalThis as unknown as {
  __mockStore?: Tables;
  __mockStoreVersion?: number;
};
if (globalForStore.__mockStoreVersion !== STORE_VERSION) {
  globalForStore.__mockStore = undefined;
}
export const store: Tables = globalForStore.__mockStore ?? seed();
globalForStore.__mockStore = store;
globalForStore.__mockStoreVersion = STORE_VERSION;

export type TableName = keyof Tables;
