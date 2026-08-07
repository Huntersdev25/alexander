"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspace } from "@/lib/auth";

export async function createProcess(formData: FormData) {
  const { org } = await getWorkspace();
  const supabase = await createClient();

  const nome = String(formData.get("nome") ?? "").trim();
  if (!nome) return;

  const { data } = await supabase
    .from("processes")
    .insert({
      org_id: org.id,
      nome,
      responsavel: String(formData.get("responsavel") ?? "").trim() || null,
      descricao: String(formData.get("descricao") ?? "").trim() || null,
      registro: String(formData.get("registro") ?? "").trim() || "FRXXXX",
    })
    .select("id")
    .single();

  revalidatePath("/app/processos");
  if (data) redirect(`/app/processos/${data.id}`);
}

export async function updateProcess(formData: FormData) {
  await getWorkspace();
  const supabase = await createClient();
  const id = String(formData.get("id"));

  await supabase
    .from("processes")
    .update({
      nome: String(formData.get("nome") ?? "").trim(),
      responsavel: String(formData.get("responsavel") ?? "").trim() || null,
      descricao: String(formData.get("descricao") ?? "").trim() || null,
      registro: String(formData.get("registro") ?? "").trim() || "FRXXXX",
      data_atualizacao: new Date().toISOString().slice(0, 10),
    })
    .eq("id", id);

  revalidatePath(`/app/processos/${id}`);
  redirect(`/app/processos/${id}`);
}

export async function deleteProcess(formData: FormData) {
  await getWorkspace();
  const supabase = await createClient();
  const id = String(formData.get("id"));
  await supabase.from("processes").delete().eq("id", id);
  revalidatePath("/app/processos");
  redirect("/app/processos");
}

export async function addRevision(formData: FormData) {
  const { org } = await getWorkspace();
  const supabase = await createClient();
  const processId = String(formData.get("process_id"));
  const rev = Number(formData.get("rev") ?? 0);

  await supabase.from("revisions").insert({
    org_id: org.id,
    process_id: processId,
    rev,
    descricao: String(formData.get("descricao") ?? "").trim() || null,
    elaborador: String(formData.get("elaborador") ?? "").trim() || null,
    verificador: String(formData.get("verificador") ?? "").trim() || null,
    aprovador: String(formData.get("aprovador") ?? "").trim() || null,
  });

  // Mantém a revisão atual do processo sincronizada
  await supabase.from("processes").update({ rev }).eq("id", processId);

  revalidatePath(`/app/processos/${processId}`);
}
