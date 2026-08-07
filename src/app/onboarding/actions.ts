"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface OnboardingState {
  error?: string;
}

export async function createOrgAction(
  _prev: OnboardingState,
  formData: FormData
): Promise<OnboardingState> {
  const nome = String(formData.get("nome") ?? "").trim();
  const sgi = String(formData.get("sgi") ?? "").trim() || null;
  const setor = String(formData.get("setor") ?? "").trim() || null;
  const nomeUsuario = String(formData.get("nomeUsuario") ?? "").trim() || null;

  if (!nome) return { error: "Informe o nome da organização." };

  const supabase = await createClient();

  // Sem autenticação: a organização é criada sem vínculo a um usuário.
  const { data: org, error: orgErr } = await supabase
    .from("organizations")
    .insert({ nome, sgi, setor })
    .select("id")
    .single();

  if (orgErr || !org) {
    return { error: "Não foi possível criar a organização." };
  }

  // Registra o responsável apenas como rótulo exibido no painel.
  if (nomeUsuario) {
    await supabase.from("memberships").insert({
      org_id: org.id,
      user_id: null as unknown as string,
      nome: nomeUsuario,
      role: "ADMIN",
    });
  }

  redirect("/app");
}
