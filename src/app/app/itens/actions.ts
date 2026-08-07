"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspace } from "@/lib/auth";
import type {
  EficaciaAvaliacao,
  ItemKind,
  ItemStage,
  OrigemTipo,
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
const ORIGENS = ["I", "E"] as const satisfies readonly OrigemTipo[];
const EFICACIAS = ["EFICAZ", "NAO_EFICAZ"] as const satisfies readonly EficaciaAvaliacao[];
const TRATAMENTOS = [
  "ER",
  "AR",
  "EF",
  "MP",
  "CR",
  "RR",
] as const satisfies readonly RiskTreatmentOption[];

/** Monta o payload comum a partir do formulário. */
function buildPayload(formData: FormData, orgId: string, processId: string) {
  const kind = (str(formData, "kind") ?? "RISCO") as ItemKind;
  const isRisk = kind === "RISCO";

  return {
    org_id: orgId,
    process_id: processId,
    item_num: num(formData, "item_num"),

    // Bloco 1 — Contexto Organizacional
    partes_interessadas: str(formData, "partes_interessadas"),
    necessidades: str(formData, "necessidades"),
    fator_questao: str(formData, "fator_questao"),
    origem: enumValue(formData, "origem", ORIGENS),

    // Bloco 2 — Identificação
    kind,
    descricao: str(formData, "descricao") ?? "",
    efeito: str(formData, "efeito"),

    // Bloco 3 — Avaliação do risco: GUT + Impacto Financeiro (VIF)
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

    // Bloco 4 — Tratamento do risco
    treatment_option: isRisk
      ? enumValue(formData, "treatment_option", TRATAMENTOS)
      : null,
    acoes_prevencao: isRisk ? str(formData, "acoes_prevencao") : null,
    acoes_mitigacao: isRisk ? str(formData, "acoes_mitigacao") : null,

    // Bloco 5 — Reavaliação do risco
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

    // Bloco 6 — Tratamento do risco residual
    acoes_adicionais: isRisk ? str(formData, "acoes_adicionais") : null,

    // Bloco 7 — Avaliação da oportunidade (VIC)
    v: !isRisk ? weight(formData, "v", VIC) : null,
    i: !isRisk ? weight(formData, "i", VIC) : null,
    c: !isRisk ? weight(formData, "c", VIC) : null,

    // Bloco 8 — Tratamento da oportunidade
    acoes_captacao: !isRisk ? str(formData, "acoes_captacao") : null,

    // Bloco 9 — Avaliação da eficácia
    avaliacao_eficacia: enumValue(formData, "avaliacao_eficacia", EFICACIAS),
    eficacia_observacao: str(formData, "eficacia_observacao"),

    stage: (str(formData, "stage") ?? "IDENTIFICACAO") as ItemStage,
  };
}

export async function createItem(formData: FormData) {
  const { org } = await getWorkspace();
  const supabase = await createClient();
  const processId = String(formData.get("process_id"));

  const payload = buildPayload(formData, org.id, processId);
  if (!payload.descricao) return;

  const { data } = await supabase
    .from("risk_items")
    .insert(payload)
    .select("id")
    .single();

  revalidatePath(`/app/processos/${processId}`);
  if (data) redirect(`/app/itens/${data.id}`);
}

export async function updateItem(formData: FormData) {
  const { org } = await getWorkspace();
  const supabase = await createClient();
  const id = String(formData.get("id"));
  const processId = String(formData.get("process_id"));

  const payload = buildPayload(formData, org.id, processId);
  await supabase.from("risk_items").update(payload).eq("id", id);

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
