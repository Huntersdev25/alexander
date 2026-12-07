"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspace } from "@/lib/auth";
import { loadCadastros } from "@/lib/cadastros";
import type {
  EficaciaAvaliacao,
  ItemKind,
  ItemStage,
  MonitoramentoFrequencia,
  RiskTreatmentOption,
} from "@/lib/types/database";

function num(formData: FormData, key: string): number | null {
  const raw = formData.get(key);
  if (raw === null || String(raw).trim() === "") return null;
  const n = Number(String(raw).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function str(formData: FormData, key: string): string | null {
  const v = String(formData.get(key) ?? "").trim();
  return v === "" ? null : v;
}

/** Peso inteiro dentro de um conjunto permitido; qualquer outra coisa vira null. */
function weight(formData: FormData, key: string, allowed: number[]): number | null {
  const v = num(formData, key);
  return v !== null && allowed.includes(v) ? v : null;
}

/** Valor de um enum textual; qualquer outra coisa vira null. */
function enumValue<T extends string>(
  formData: FormData,
  key: string,
  allowed: readonly T[]
): T | null {
  const v = str(formData, key);
  return v !== null && (allowed as readonly string[]).includes(v) ? (v as T) : null;
}

const GUT = [1, 2, 3, 4, 5];
const VIF = [1, 2, 3, 4, 5];
const VIC = [1, 3, 9];
const EFICACIAS = ["EFICAZ", "NAO_EFICAZ"] as const satisfies readonly EficaciaAvaliacao[];
const TRATAMENTOS = [
  "ER",
  "AR",
  "EF",
  "MP",
  "CR",
  "RR",
] as const satisfies readonly RiskTreatmentOption[];

const FREQUENCIAS = [
  "MENSAL",
  "TRIMESTRAL",
  "SEMESTRAL",
  "ANUAL",
] as const satisfies readonly MonitoramentoFrequencia[];

/**
 * Monta o payload a partir do formulário. Os campos de contexto e de
 * identificação chegam como ids do módulo Cadastro; os textos gravados na
 * linha da matriz são o retrato desses cadastros no momento do salvamento.
 * Ids de outra organização (ou inexistentes) são descartados.
 */
async function buildPayload(formData: FormData, orgId: string, revisadoPor: string) {
  const kind = (str(formData, "kind") === "OPORTUNIDADE" ? "OPORTUNIDADE" : "RISCO") as ItemKind;
  const isRisk = kind === "RISCO";
  const cad = await loadCadastros(orgId);
  const pick = <T extends { id: string }>(rows: T[], key: string) =>
    rows.find((r) => r.id === str(formData, key)) ?? null;

  const area = pick(cad.areas, "area_id");
  const processo = pick(cad.processos, "process_id");
  const parte = pick(cad.partes, "parte_id");
  // A cadeia precisa ser coerente: necessidade da parte, fator da necessidade.
  const nec = pick(cad.necessidades, "necessidade_id");
  const necessidade = nec && nec.parte_id === parte?.id ? nec : null;
  const fat = pick(cad.fatores, "fator_id");
  const fator = fat && fat.necessidade_id === necessidade?.id ? fat : null;
  const c = pick(cad.catalogo, "catalogo_id");
  const catalogo = c && c.kind === kind ? c : null;
  const e = pick(cad.efeitos, "efeito_id");
  const efeito = e && e.kind === kind ? e : null;

  return {
    org_id: orgId,
    process_id: processo?.id ?? "",
    area_id: area?.id ?? processo?.area_id ?? null,

    // Aba 1 — Contexto
    parte_id: parte?.id ?? null,
    necessidade_id: necessidade?.id ?? null,
    fator_id: fator?.id ?? null,
    partes_interessadas: parte?.nome ?? null,
    necessidades: necessidade?.descricao ?? null,
    fator_questao: fator?.descricao ?? null,
    origem: fator?.origem ?? null,

    // Aba 2 — Identificação
    kind,
    catalogo_id: catalogo?.id ?? null,
    efeito_id: efeito?.id ?? null,
    descricao: catalogo?.nome ?? "",
    descricao_detalhe: catalogo?.descricao ?? null,
    efeito: efeito?.descricao ?? null,

    // Aba 3 — Avaliação do risco: GUT + Impacto Financeiro (VIF)
    g: isRisk ? weight(formData, "g", GUT) : null,
    u: isRisk ? weight(formData, "u", GUT) : null,
    t: isRisk ? weight(formData, "t", GUT) : null,
    cr: isRisk ? weight(formData, "cr", VIF) : null,
    lc: isRisk ? weight(formData, "lc", VIF) : null,
    ia: isRisk ? weight(formData, "ia", VIF) : null,
    custo_do_risco_valor: isRisk ? num(formData, "custo_do_risco_valor") : null,
    lucro_cessante_valor: isRisk ? num(formData, "lucro_cessante_valor") : null,
    investimento_em_acao_valor: isRisk
      ? num(formData, "investimento_em_acao_valor")
      : null,

    // Aba 4 — Tratamento (+ monitoramento, comum a risco e oportunidade)
    treatment_option: isRisk
      ? enumValue(formData, "treatment_option", TRATAMENTOS)
      : null,
    acoes_prevencao: isRisk ? str(formData, "acoes_prevencao") : null,
    acoes_mitigacao: isRisk ? str(formData, "acoes_mitigacao") : null,
    monitoramento_metodo: str(formData, "monitoramento_metodo"),
    monitoramento_frequencia: enumValue(formData, "monitoramento_frequencia", FREQUENCIAS),

    // Aba 5 — Reavaliação do risco
    g2: isRisk ? weight(formData, "g2", GUT) : null,
    u2: isRisk ? weight(formData, "u2", GUT) : null,
    t2: isRisk ? weight(formData, "t2", GUT) : null,
    cr2: isRisk ? weight(formData, "cr2", VIF) : null,
    lc2: isRisk ? weight(formData, "lc2", VIF) : null,
    ia2: isRisk ? weight(formData, "ia2", VIF) : null,
    custo_do_risco2_valor: isRisk ? num(formData, "custo_do_risco2_valor") : null,
    lucro_cessante2_valor: isRisk ? num(formData, "lucro_cessante2_valor") : null,
    investimento_em_acao2_valor: isRisk
      ? num(formData, "investimento_em_acao2_valor")
      : null,
    acoes_adicionais: isRisk ? str(formData, "acoes_adicionais") : null,
    monitoramento_metodo2: isRisk ? str(formData, "monitoramento_metodo2") : null,
    monitoramento_frequencia2: isRisk
      ? enumValue(formData, "monitoramento_frequencia2", FREQUENCIAS)
      : null,

    // Avaliação da oportunidade (VIC)
    v: !isRisk ? weight(formData, "v", VIC) : null,
    i: !isRisk ? weight(formData, "i", VIC) : null,
    c: !isRisk ? weight(formData, "c", VIC) : null,
    acoes_captacao: !isRisk ? str(formData, "acoes_captacao") : null,

    // Aba 6 — Eficácia
    avaliacao_eficacia: enumValue(formData, "avaliacao_eficacia", EFICACIAS),
    eficacia_observacao: str(formData, "eficacia_observacao"),

    stage: (str(formData, "stage") ?? "IDENTIFICACAO") as ItemStage,

    // Rastreabilidade automática: usuário atual + data do sistema.
    revisado_por: revisadoPor,
    revisado_em: new Date().toISOString(),
  };
}

export async function createItem(formData: FormData) {
  const { org, label } = await getWorkspace();
  const supabase = await createClient();

  const payload = await buildPayload(formData, org.id, label);
  if (!payload.descricao || !payload.process_id) return;

  // item_num fica nulo: o identificador (seq) é gerado pelo banco ao salvar.
  const { data } = await supabase
    .from("risk_items")
    .insert({ ...payload, item_num: null })
    .select("id")
    .single();

  revalidatePath(`/app/processos/${payload.process_id}`);
  if (data) redirect(`/app/itens/${data.id}`);
}

export async function updateItem(formData: FormData) {
  const { org, label } = await getWorkspace();
  const supabase = await createClient();
  const id = String(formData.get("id"));

  const payload = await buildPayload(formData, org.id, label);
  if (!payload.descricao || !payload.process_id) return;

  // O tipo (e o número) não mudam depois de criados.
  const { kind: _kind, ...update } = payload;
  void _kind;
  await supabase.from("risk_items").update(update).eq("id", id).eq("org_id", org.id);

  revalidatePath(`/app/itens/${id}`);
  redirect(`/app/itens/${id}`);
}

export async function deleteItem(formData: FormData) {
  await getWorkspace();
  const supabase = await createClient();
  const id = String(formData.get("id"));
  const processId = String(formData.get("process_id"));
  await supabase.from("risk_items").delete().eq("id", id);
  revalidatePath(`/app/processos/${processId}`);
  redirect(`/app/processos/${processId}`);
}

// -------- Ações vinculadas a um item --------
export async function addAction(formData: FormData) {
  const { org } = await getWorkspace();
  const supabase = await createClient();
  const itemId = String(formData.get("item_id"));

  await supabase.from("actions").insert({
    org_id: org.id,
    item_id: itemId,
    descricao: String(formData.get("descricao") ?? "").trim(),
    responsavel: str(formData, "responsavel"),
    prazo: str(formData, "prazo"),
  });

  revalidatePath(`/app/itens/${itemId}`);
}

export async function setActionStatus(formData: FormData) {
  await getWorkspace();
  const supabase = await createClient();
  const itemId = String(formData.get("item_id"));
  await supabase
    .from("actions")
    .update({ status: String(formData.get("status")) as never })
    .eq("id", String(formData.get("id")));
  revalidatePath(`/app/itens/${itemId}`);
}
