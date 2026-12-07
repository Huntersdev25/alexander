import { createClient } from "@/lib/supabase/server";
import type {
  Area,
  CatalogoItem,
  Efeito,
  Fator,
  Necessidade,
  ParteInteressada,
  Process,
  Requisito,
  Responsavel,
} from "@/lib/types/database";
import type { CadastroDef, CadastroSlug } from "@/lib/cadastro-defs";

export interface CadastrosData {
  areas: Area[];
  processos: Process[];
  partes: ParteInteressada[];
  necessidades: Necessidade[];
  requisitos: Requisito[];
  fatores: Fator[];
  catalogo: CatalogoItem[];
  efeitos: Efeito[];
  responsaveis: Responsavel[];
}

/** Carrega todos os cadastros da organização (volumes pequenos por natureza). */
export async function loadCadastros(orgId: string): Promise<CadastrosData> {
  const supabase = await createClient();
  // A tabela varia; o resultado é tipado logo abaixo, tabela a tabela.
  const q = (t: string) =>
    supabase
      .from(t as "areas")
      .select("*")
      .eq("org_id", orgId)
      .order("created_at", { ascending: true }) as PromiseLike<{ data: unknown[] | null }>;

  const [areas, processos, partes, necessidades, requisitos, fatores, catalogo, efeitos, responsaveis] =
    await Promise.all([
      q("areas"),
      q("processes"),
      q("partes_interessadas"),
      q("necessidades"),
      q("requisitos"),
      q("fatores"),
      q("catalogo"),
      q("efeitos"),
      q("responsaveis"),
    ]);

  return {
    areas: (areas.data ?? []) as Area[],
    processos: (processos.data ?? []) as Process[],
    partes: (partes.data ?? []) as ParteInteressada[],
    necessidades: (necessidades.data ?? []) as Necessidade[],
    requisitos: (requisitos.data ?? []) as Requisito[],
    fatores: (fatores.data ?? []) as Fator[],
    catalogo: (catalogo.data ?? []) as CatalogoItem[],
    efeitos: (efeitos.data ?? []) as Efeito[],
    responsaveis: (responsaveis.data ?? []) as Responsavel[],
  };
}

type AnyRow = Record<string, unknown> & { id: string };

/** Registros de um cadastro, já filtrados pelo tipo fixo (risco/oportunidade). */
export function rowsFor(def: CadastroDef, data: CadastrosData): AnyRow[] {
  const map: Record<CadastroSlug, AnyRow[]> = {
    areas: data.areas,
    processos: data.processos,
    "partes-interessadas": data.partes,
    necessidades: data.necessidades,
    fatores: data.fatores,
    riscos: data.catalogo.filter((c) => c.kind === "RISCO"),
    "efeitos-risco": data.efeitos.filter((e) => e.kind === "RISCO"),
    oportunidades: data.catalogo.filter((c) => c.kind === "OPORTUNIDADE"),
    "efeitos-oportunidade": data.efeitos.filter((e) => e.kind === "OPORTUNIDADE"),
    responsaveis: data.responsaveis,
  } as unknown as Record<CadastroSlug, AnyRow[]>;
  return map[def.slug];
}

export interface RefOption {
  id: string;
  label: string;
}

/** Opções de um campo de vínculo (ex.: Área do processo). */
export function refOptions(slug: CadastroSlug, data: CadastrosData): RefOption[] {
  switch (slug) {
    case "areas":
      return data.areas.map((a) => ({ id: a.id, label: a.nome }));
    case "partes-interessadas":
      return data.partes.map((p) => ({ id: p.id, label: p.nome }));
    case "necessidades":
      return data.necessidades.map((n) => ({
        id: n.id,
        label: `${data.partes.find((p) => p.id === n.parte_id)?.nome ?? "—"} › ${n.descricao}`,
      }));
    default:
      return [];
  }
}

export interface ResponsavelLinha {
  key: string;
  nome: string;
  cargo: string | null;
  origem: "MANUAL" | "GESTOR_AREA" | "RESPONSAVEL_PROCESSO";
  /** Área ou processo de onde veio, para os automáticos. */
  vinculo?: string;
}

/**
 * Lista completa de responsáveis: os cadastrados manualmente + todos os
 * Gestores de Área e Responsáveis por Processo, automaticamente.
 */
export function responsaveisTodos(data: CadastrosData): ResponsavelLinha[] {
  return [
    ...data.responsaveis.map((r) => ({
      key: r.id,
      nome: r.nome,
      cargo: r.cargo,
      origem: "MANUAL" as const,
    })),
    ...data.areas
      .filter((a) => a.gestor)
      .map((a) => ({
        key: `area-${a.id}`,
        nome: a.gestor!,
        cargo: a.cargo,
        origem: "GESTOR_AREA" as const,
        vinculo: a.nome,
      })),
    ...data.processos
      .filter((p) => p.responsavel)
      .map((p) => ({
        key: `proc-${p.id}`,
        nome: p.responsavel!,
        cargo: p.cargo,
        origem: "RESPONSAVEL_PROCESSO" as const,
        vinculo: p.nome,
      })),
  ];
}

/** Opções de todos os campos de vínculo de um cadastro. */
export function fieldOptions(def: CadastroDef, data: CadastrosData) {
  const out: Record<string, RefOption[]> = {};
  for (const f of def.fields) if (f.kind === "ref" && f.ref) out[f.name] = refOptions(f.ref, data);
  return out;
}

/** Linha de apoio exibida sob o título de cada registro na lista. */
export function resumo(def: CadastroDef, row: AnyRow, data: CadastrosData): string {
  const s = (k: string) => (row[k] ? String(row[k]) : null);
  const join = (...xs: (string | null | undefined)[]) => xs.filter(Boolean).join(" · ");
  switch (def.slug) {
    case "areas":
      return join(s("gestor") && `Gestor: ${s("gestor")}`, s("cargo"), s("email"), s("celular"));
    case "processos":
      return join(
        `Área: ${data.areas.find((a) => a.id === row.area_id)?.nome ?? "—"}`,
        s("responsavel") && `Responsável: ${s("responsavel")}`,
        s("email")
      );
    case "necessidades": {
      const parte = data.partes.find((p) => p.id === row.parte_id)?.nome;
      const reqs = data.requisitos.filter((r) => r.necessidade_id === row.id).length;
      return join(
        `Parte interessada: ${parte ?? "—"}`,
        row.requisitos_vinculados ? `Requisitos vinculados: SIM (${reqs})` : "Requisitos vinculados: NÃO"
      );
    }
    case "fatores": {
      const nec = data.necessidades.find((n) => n.id === row.necessidade_id);
      const parte = data.partes.find((p) => p.id === nec?.parte_id)?.nome;
      return join(
        `${parte ?? "—"} › ${nec?.descricao ?? "—"}`,
        row.origem === "I" ? "Origem: I – Interna" : "Origem: E – Externa"
      );
    }
    case "riscos":
    case "oportunidades":
    case "partes-interessadas":
      return s("descricao") ?? "";
    case "responsaveis":
      return s("cargo") ?? "";
    default:
      return "";
  }
}
