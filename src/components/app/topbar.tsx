"use client";

import { useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { setCurrentUser } from "@/app/app/usuario-actions";
import { UserRound } from "lucide-react";

const ROLE_LABEL: Record<string, string> = {
  ADMIN: "Administrador do Sistema",
  ELABORADOR: "Usuário",
  VERIFICADOR: "Usuário",
  APROVADOR: "Usuário",
  LEITOR: "Usuário (leitura)",
};

/**
 * Barra superior com o seletor do usuário atual. O app ainda não tem login:
 * o usuário escolhido aqui é o "login" simulado (ver src/lib/auth.ts).
 */
export function Topbar({
  orgName,
  users,
  currentId,
}: {
  orgName: string;
  users: { id: string; nome: string | null; role: string }[];
  currentId: string | null;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const atual = users.find((u) => u.id === currentId);

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-6 py-3">
      <div className="flex flex-col">
        <span className="text-sm font-semibold">{orgName}</span>
        <span className="text-xs text-muted-foreground">
          {atual ? ROLE_LABEL[atual.role] ?? "Usuário" : "—"}
        </span>
      </div>
      <div className="flex items-center gap-3">
        {users.length > 0 && (
          <form ref={formRef} action={setCurrentUser} className="flex items-center gap-2">
            <UserRound className="h-4 w-4 text-muted-foreground" />
            <label htmlFor="membership_id" className="sr-only">
              Usuário atual
            </label>
            <select
              id="membership_id"
              name="membership_id"
              defaultValue={currentId ?? undefined}
              onChange={() => formRef.current?.requestSubmit()}
              className="h-8 rounded-md border border-input bg-card px-2 text-xs"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome ?? "Sem nome"}
                </option>
              ))}
            </select>
          </form>
        )}
        <Badge
          className="bg-[#fef3c7] text-[#92400e]"
          title="Ainda não há login: o usuário é escolhido neste seletor, sem senha"
        >
          Usuário simulado
        </Badge>
      </div>
    </header>
  );
}
