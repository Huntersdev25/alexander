"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getWorkspace } from "@/lib/auth";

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
