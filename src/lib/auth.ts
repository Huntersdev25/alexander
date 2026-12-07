import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Membership, Organization } from "@/lib/types/database";

/**
 * USUÁRIO SIMULADO — este aplicativo ainda não possui autenticação real.
 *
 * O "usuário atual" é escolhido no seletor da barra superior e guardado em um
 * cookie. Ele identifica quem revisou/atualizou cada item, guarda as
 * preferências do dashboard e decide quem é Administrador do Sistema (único
 * perfil que altera os parâmetros de avaliação). NÃO há segurança: qualquer
 * pessoa que alcance a URL pode se passar por qualquer usuário. Antes de expor
 * o app com dados reais, substitua por login (Supabase Auth).
 */
export const USER_COOKIE = "auditoria_uid";

export interface WorkspaceContext {
  org: Organization;
  /** Usuário atual (simulado). */
  membership: Membership | null;
  /** Todos os usuários da organização — opções do seletor. */
  users: Membership[];
  /** Nome exibido e gravado como "Responsável pela Revisão/Atualização". */
  label: string;
  isAdmin: boolean;
}

/**
 * Carrega a organização ativa e o usuário atual (cookie), sem verificação de
 * identidade. Usa a primeira organização cadastrada; se não houver, envia ao
 * onboarding.
 */
export async function getWorkspace(): Promise<WorkspaceContext> {
  const supabase = await createClient();

  const { data: org } = await supabase
    .from("organizations")
    .select("*")
    .limit(1)
    .maybeSingle();

  if (!org) redirect("/onboarding");

  const { data: users } = await supabase
    .from("memberships")
    .select("*")
    .eq("org_id", org.id)
    .order("created_at", { ascending: true });

  const lista = users ?? [];
  const uid = (await cookies()).get(USER_COOKIE)?.value;
  const membership = lista.find((u) => u.id === uid) ?? lista[0] ?? null;

  return {
    org,
    membership,
    users: lista,
    label: membership?.nome ?? "Usuário não identificado",
    isAdmin: membership?.role === "ADMIN",
  };
}

/** Garante que o usuário atual é Administrador do Sistema. */
export async function requireAdmin(): Promise<WorkspaceContext> {
  const ws = await getWorkspace();
  if (!ws.isAdmin) redirect("/app");
  return ws;
}
