"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { USER_COOKIE } from "@/lib/auth";

/** Troca o usuário atual (simulado). Ver a nota em src/lib/auth.ts. */
export async function setCurrentUser(formData: FormData) {
  const id = String(formData.get("membership_id") ?? "");
  if (!id) return;
  (await cookies()).set(USER_COOKIE, id, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/app", "layout");
}
