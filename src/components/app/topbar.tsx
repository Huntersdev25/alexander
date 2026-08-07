import { Badge } from "@/components/ui/badge";

/**
 * Barra superior. O aplicativo não tem autenticação, então não há usuário
 * logado nem ação de sair — apenas a identificação da organização.
 */
export function Topbar({ orgName, label }: { orgName: string; label: string }) {
  return (
    <header className="flex items-center justify-between border-b border-border bg-card px-6 py-3">
      <div className="flex flex-col">
        <span className="text-sm font-semibold">{orgName}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <Badge
        className="bg-[#fef3c7] text-[#92400e]"
        title="Este painel não exige login — qualquer pessoa com a URL tem acesso total"
      >
        Acesso livre
      </Badge>
    </header>
  );
}
