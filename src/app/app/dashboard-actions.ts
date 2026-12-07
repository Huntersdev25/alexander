"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getWorkspace } from "@/lib/auth";
import { DEFAULT_WIDGETS, isWidget } from "@/lib/dashboard";

/** Salva os blocos escolhidos pelo usuário atual para o seu dashboard. */
export async function saveDashboard(formData: FormData) {
  const { org, membership } = await getWorkspace();
  if (!membership) return;
  const supabase = await createClient();

  const widgets =
    formData.get("restaurar") === "1"
      ? DEFAULT_WIDGETS
      : formData.getAll("widgets").map(String).filter(isWidget);

  const { data: atual } = await supabase
    .from("user_preferences")
    .select("id")
    .eq("membership_id", membership.id)
    .maybeSingle();

  if (atual) {
    await supabase
      .from("user_preferences")
      .update({ dashboard_widgets: widgets, updated_at: new Date().toISOString() })
      .eq("id", atual.id);
  } else {
    await supabase.from("user_preferences").insert({
      org_id: org.id,
      membership_id: membership.id,
      dashboard_widgets: widgets,
    });
  }
  revalidatePath("/app");
}
