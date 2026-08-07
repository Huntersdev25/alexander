import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Membership, Organization } from "@/lib/types/database";

/**
 * ACESSO ABERTO — este aplicativo não possui autenticação.
 *
 * Qualquer pessoa que alcance a URL tem acesso total de leitura e escrita à
 * matriz de riscos. Decisão explícita do responsável pelo projeto, para uso
 * como painel interno / demonstração. Se o app for exposto publicamente com
 * dados reais, reintroduza autenticação antes.
 */
export interface WorkspaceContext {
  org: Organization;
  membership: Membership | null;
  /** Rótulo exibido na barra superior no lugar do usuário logado. */
  label: string;
}

/**
 * Carrega a organização ativa do workspace, sem verificação de identidade.
 * Usa a primeira organização cadastrada; se não houver, envia ao onboarding.
 */
export async function getWorkspace(): Promise<WorkspaceContext> {
  const supabase = await createClient();

  const { data: org } = await supabase
    .from("organizations")
    .select("*")
    .limit(1)
    .maybeSingle();

  if (!org) redirect("/onboarding");

  const { data: membership } = await supabase
    .from("memberships")
    .select("*")
    .eq("org_id", org.id)
    .limit(1)
    .maybeSingle();

  return {
    org,
    membership: membership ?? null,
    label: membership?.nome ?? "Acesso livre",
  };
}
