import { createClient } from "@/lib/supabase/server";
import { resolveCriteria } from "@/domain/criteria";
import type { ItemKind } from "@/lib/types/database";

/** Parâmetros de avaliação efetivos do cliente (padrão + ajustes do administrador). */
export async function getOrgCriteria(orgId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("criteria_overrides").select("*").eq("org_id", orgId);
  return resolveCriteria(data ?? []);
}

/**
 * Próximo identificador de cada tipo, só para exibição no formulário. O número
 * definitivo é atribuído pelo banco no salvamento (gatilho set_risk_item_seq).
 */
export async function getNextSeq(orgId: string): Promise<Record<ItemKind, number>> {
  const supabase = await createClient();
  const { data } = await supabase.from("risk_items").select("kind, seq").eq("org_id", orgId);
  const next = { RISCO: 1, OPORTUNIDADE: 1 };
  for (const r of data ?? []) next[r.kind] = Math.max(next[r.kind], (r.seq ?? 0) + 1);
  return next;
}
