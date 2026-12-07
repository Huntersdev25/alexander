import { createClient } from "@/lib/supabase/server";
import { loadCadastros } from "@/lib/cadastros";
import {
  applyFilters,
  parseFields,
  parseFilters,
  parseTrace,
  sortForReport,
  STAGE_LABELS,
  type ReportRow,
} from "@/lib/report";
import type { RiskItem } from "@/lib/types/database";

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

/** Itens filtrados e ordenados + cadastros, a partir dos parâmetros da URL. */
export async function loadReport(orgId: string, params: Params) {
  const supabase = await createClient();
  const [cad, { data }] = await Promise.all([
    loadCadastros(orgId),
    supabase.from("risk_items").select("*").eq("org_id", orgId),
  ]);

  const filters = parseFilters(params);
  const items = sortForReport(
    applyFilters((data ?? []) as RiskItem[], filters, cad.processos),
    cad.processos
  );
  const rows: ReportRow[] = items.map((item) => {
    const processo = cad.processos.find((p) => p.id === item.process_id);
    const area = cad.areas.find((a) => a.id === (item.area_id ?? processo?.area_id));
    return { item, processo, area };
  });

  return {
    cad,
    filters,
    rows,
    fields: parseFields(params),
    trace: parseTrace(params),
  };
}

/** Frase com os filtros aplicados, para o cabeçalho do relatório. */
export function describeFilters(
  f: ReturnType<typeof parseFilters>,
  cad: Awaited<ReturnType<typeof loadCadastros>>
): string {
  const partes = [
    f.area && `Área: ${cad.areas.find((a) => a.id === f.area)?.nome ?? "—"}`,
    f.processo && `Processo: ${cad.processos.find((p) => p.id === f.processo)?.nome ?? "—"}`,
    f.tipo && (f.tipo === "RISCO" ? "Somente riscos" : "Somente oportunidades"),
    f.significancia && (f.significancia === "SIGN" ? "Somente significativos" : "Somente não significativos"),
    f.estagio && `Etapa: ${STAGE_LABELS[f.estagio]}`,
  ].filter(Boolean);
  return partes.length ? partes.join(" · ") : "Todos os itens da matriz";
}
