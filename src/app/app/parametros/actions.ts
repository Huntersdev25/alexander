"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { CRITERIOS } from "@/domain/criteria";

/**
 * Grava os parâmetros de um critério SOMENTE para o cliente (organização)
 * atual. Linhas iguais ao padrão não são guardadas: o cliente volta a seguir o
 * padrão automaticamente. Exclusivo do Administrador do Sistema.
 */
export async function saveCriterio(formData: FormData) {
  const { org } = await requireAdmin();
  const supabase = await createClient();
  const def = CRITERIOS.find((c) => c.key === formData.get("criterio"));
  if (!def) return;
  const restaurar = formData.get("restaurar") === "1";

  const { data: atuais } = await supabase
    .from("criteria_overrides")
    .select("*")
    .eq("org_id", org.id)
    .eq("criterio", def.key);

  for (const row of def.rows) {
    const parametro = String(formData.get(`parametro_${row.peso}`) ?? "").trim();
    const descricao = String(formData.get(`descricao_${row.peso}`) ?? "").trim();
    const existente = (atuais ?? []).find((o) => o.peso === row.peso);
    const igualPadrao =
      restaurar ||
      !parametro ||
      !descricao ||
      (parametro === row.parametro && descricao === row.descricao);

    if (igualPadrao) {
      if (existente) await supabase.from("criteria_overrides").delete().eq("id", existente.id);
    } else if (existente) {
      await supabase
        .from("criteria_overrides")
        .update({ parametro, descricao, updated_at: new Date().toISOString() })
        .eq("id", existente.id);
    } else {
      await supabase.from("criteria_overrides").insert({
        org_id: org.id,
        criterio: def.key,
        peso: row.peso,
        parametro,
        descricao,
      });
    }
  }

  revalidatePath("/app/parametros");
  redirect(`/app/parametros?ok=${encodeURIComponent(def.label)}#${def.key}`);
}
