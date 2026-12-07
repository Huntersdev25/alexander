"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspace } from "@/lib/auth";
import {
  getCadastroDef,
  type CadastroDef,
  type CadastroSlug,
  type CadastroTable,
} from "@/lib/cadastro-defs";

type Values = Record<string, string | boolean | null>;
type Db = Awaited<ReturnType<typeof createClient>>;

/** supabase-js tipa cada tabela; aqui a tabela vem da definição do cadastro. */
function table(db: Db, t: CadastroTable | "risk_items" | "requisitos") {
  return db.from(t as "areas") as unknown as {
    select: (c: string) => {
      eq: (c: string, v: unknown) => PromiseLike<{ data: Record<string, unknown>[] | null }> & {
        eq: (c: string, v: unknown) => PromiseLike<{ data: Record<string, unknown>[] | null }>;
        maybeSingle: () => PromiseLike<{ data: Record<string, unknown> | null }>;
      };
    };
    insert: (p: Values) => {
      select: (c: string) => { single: () => PromiseLike<{ data: Record<string, unknown> | null }> };
    };
    update: (p: Values) => { eq: (c: string, v: unknown) => PromiseLike<unknown> };
    delete: () => { eq: (c: string, v: unknown) => PromiseLike<unknown> };
  };
}

const REF_TABLE: Partial<Record<CadastroSlug, CadastroTable>> = {
  areas: "areas",
  "partes-interessadas": "partes_interessadas",
  necessidades: "necessidades",
};

/** Lê e valida os campos de um cadastro. Retorna o payload ou uma mensagem de erro. */
async function buildValues(
  db: Db,
  def: CadastroDef,
  orgId: string,
  read: (name: string) => string
): Promise<{ values: Values } | { error: string }> {
  const values: Values = {};
  for (const f of def.fields) {
    const raw = read(f.name).trim();
    if (f.kind === "simnao") {
      values[f.name] = raw === "SIM";
      continue;
    }
    if (f.required && raw === "") return { error: `Preencha o campo “${f.label}”.` };
    if (f.kind === "origem" && raw !== "" && raw !== "I" && raw !== "E") {
      return { error: "Origem inválida." };
    }
    if (f.kind === "ref" && raw !== "") {
      const { data } = await table(db, REF_TABLE[f.ref!]!)
        .select("id")
        .eq("id", raw)
        .eq("org_id", orgId);
      if (!data || data.length === 0) return { error: `“${f.label}” não encontrado.` };
    }
    values[f.name] = raw === "" ? null : raw;
  }
  if (def.fixed) values.kind = def.fixed.kind;
  return { values };
}

/** Insere um registro de cadastro. Usado pelo formulário e pelo "Novo Cadastro" rápido. */
async function insertCadastro(db: Db, def: CadastroDef, orgId: string, values: Values) {
  const extra: Values =
    def.table === "processes"
      ? { rev: 0 as unknown as string, data_atualizacao: new Date().toISOString().slice(0, 10) }
      : {};
  const { data } = await table(db, def.table)
    .insert({ ...values, ...extra, org_id: orgId })
    .select("*")
    .single();
  return data;
}

function back(slug: string, params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return `/app/cadastro/${slug}${qs ? `?${qs}` : ""}`;
}

export async function saveCadastro(formData: FormData) {
  const { org } = await getWorkspace();
  const db = await createClient();
  const def = getCadastroDef(String(formData.get("slug")));
  if (!def) redirect("/app/cadastro");

  const id = String(formData.get("id") ?? "");
  const built = await buildValues(db, def, org.id, (n) => String(formData.get(n) ?? ""));
  if ("error" in built) {
    redirect(id ? `/app/cadastro/${def.slug}/${id}?erro=${encodeURIComponent(built.error)}` : back(def.slug, { erro: built.error }));
  }

  let savedId = id;
  if (id) {
    const extra: Values =
      def.table === "processes" ? { data_atualizacao: new Date().toISOString().slice(0, 10) } : {};
    await table(db, def.table).update({ ...built.values, ...extra }).eq("id", id);
  } else {
    const row = await insertCadastro(db, def, org.id, built.values);
    savedId = String(row?.id ?? "");
  }

  revalidatePath(`/app/cadastro/${def.slug}`);
  revalidatePath("/app", "layout");

  // Necessidade com requisitos vinculados: segue para o cadastro um a um.
  if (def.slug === "necessidades" && built.values.requisitos_vinculados && savedId) {
    redirect(`/app/cadastro/necessidades/${savedId}?ok=1#requisitos`);
  }
  redirect(back(def.slug, { ok: id ? "Alterações salvas." : "Cadastro incluído." }));
}

/** Onde cada cadastro é referenciado — impede excluir algo em uso. */
const USOS: Record<CadastroSlug, { table: CadastroTable | "risk_items"; col: string; oque: string }[]> = {
  areas: [
    { table: "processes", col: "area_id", oque: "processo(s)" },
    { table: "risk_items", col: "area_id", oque: "item(ns) da matriz" },
  ],
  processos: [{ table: "risk_items", col: "process_id", oque: "item(ns) da matriz" }],
  "partes-interessadas": [{ table: "necessidades", col: "parte_id", oque: "necessidade(s)/expectativa(s)" }],
  necessidades: [
    { table: "fatores", col: "necessidade_id", oque: "fator(es)/questão(ões)" },
    { table: "risk_items", col: "necessidade_id", oque: "item(ns) da matriz" },
  ],
  fatores: [{ table: "risk_items", col: "fator_id", oque: "item(ns) da matriz" }],
  riscos: [{ table: "risk_items", col: "catalogo_id", oque: "item(ns) da matriz" }],
  oportunidades: [{ table: "risk_items", col: "catalogo_id", oque: "item(ns) da matriz" }],
  "efeitos-risco": [{ table: "risk_items", col: "efeito_id", oque: "item(ns) da matriz" }],
  "efeitos-oportunidade": [{ table: "risk_items", col: "efeito_id", oque: "item(ns) da matriz" }],
  responsaveis: [],
};

export async function deleteCadastro(formData: FormData) {
  const { org } = await getWorkspace();
  const db = await createClient();
  const def = getCadastroDef(String(formData.get("slug")));
  if (!def) redirect("/app/cadastro");
  const id = String(formData.get("id"));

  for (const uso of USOS[def.slug]) {
    const { data } = await table(db, uso.table).select("id").eq(uso.col, id).eq("org_id", org.id);
    if (data && data.length > 0) {
      redirect(
        back(def.slug, {
          erro: `Não é possível excluir ${def.singular}: está em uso em ${data.length} ${uso.oque}.`,
        })
      );
    }
  }

  if (def.slug === "necessidades") {
    await table(db, "requisitos").delete().eq("necessidade_id", id);
  }
  await table(db, def.table).delete().eq("id", id);
  revalidatePath(`/app/cadastro/${def.slug}`);
  redirect(back(def.slug, { ok: "Cadastro excluído." }));
}

// ----- Requisitos legais e normativos (salvos um a um) ---------------------

export async function addRequisito(formData: FormData) {
  const { org } = await getWorkspace();
  const db = await createClient();
  const necessidadeId = String(formData.get("necessidade_id"));
  const descricao = String(formData.get("descricao") ?? "").trim();
  const tipo = formData.get("tipo") === "NORMATIVO" ? "NORMATIVO" : "LEGAL";
  if (descricao) {
    await db.from("requisitos").insert({
      org_id: org.id,
      necessidade_id: necessidadeId,
      tipo,
      descricao,
    });
  }
  revalidatePath(`/app/cadastro/necessidades/${necessidadeId}`);
  redirect(`/app/cadastro/necessidades/${necessidadeId}?salvo=1#requisitos`);
}

export async function deleteRequisito(formData: FormData) {
  await getWorkspace();
  const db = await createClient();
  const necessidadeId = String(formData.get("necessidade_id"));
  await db.from("requisitos").delete().eq("id", String(formData.get("id")));
  revalidatePath(`/app/cadastro/necessidades/${necessidadeId}`);
  redirect(`/app/cadastro/necessidades/${necessidadeId}#requisitos`);
}

// ----- "Novo Cadastro" a partir das listas suspensas da matriz -------------

export type QuickCreateResult =
  | { ok: true; row: Record<string, unknown> & { id: string } }
  | { ok: false; error: string };

/** Cria um registro sem sair do formulário da matriz e devolve-o para seleção. */
export async function quickCreate(
  slug: CadastroSlug,
  input: Record<string, string>
): Promise<QuickCreateResult> {
  const { org } = await getWorkspace();
  const db = await createClient();
  const def = getCadastroDef(slug);
  if (!def) return { ok: false, error: "Cadastro desconhecido." };

  const built = await buildValues(db, def, org.id, (n) => input[n] ?? "");
  if ("error" in built) return { ok: false, error: built.error };

  const row = await insertCadastro(db, def, org.id, built.values);
  if (!row) return { ok: false, error: "Não foi possível salvar." };
  revalidatePath(`/app/cadastro/${def.slug}`);
  return { ok: true, row: row as Record<string, unknown> & { id: string } };
}
