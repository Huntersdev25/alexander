import Link from "next/link";
import { getWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PriorityBadge, SignificanceBadge } from "@/components/app/score-badges";
import { opportunitySignificance } from "@/domain/scoring";
import { itemCode } from "@/domain/types";
import { Plus } from "lucide-react";

export default async function ItensPage() {
  const { org } = await getWorkspace();
  const supabase = await createClient();

  const { data: items } = await supabase
    .from("risk_items")
    .select("id, seq, kind, descricao, total, total2, vic, stage, process_id, processes(nome)")
    .eq("org_id", org.id)
    .order("total", { ascending: false });

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Riscos e Oportunidades</h1>
          <p className="text-muted-foreground">
            Todos os itens da matriz, ordenados pela pontuação total (GxUxT + VIF).
          </p>
        </div>
        <Link href="/app/itens/novo">
          <Button>
            <Plus className="h-4 w-4" /> Novo Item da Matriz
          </Button>
        </Link>
      </div>

      <div className="flex flex-col gap-2">
        {(items ?? []).length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhum item cadastrado ainda.</p>
        )}
        {(items ?? []).map((it) => {
          const isRisk = it.kind === "RISCO";
          const proc = (it.processes as unknown as { nome: string } | null)?.nome;
          return (
            <Link key={it.id} href={`/app/itens/${it.id}`}>
              <Card className="transition-colors hover:border-primary">
                <CardContent className="flex flex-wrap items-center gap-3 p-4">
                  <Badge
                    className={
                      isRisk ? "bg-[#fef3c7] text-[#92400e]" : "bg-[#dcfce7] text-[#166534]"
                    }
                  >
                    <span className="font-mono">{itemCode(it.kind, it.seq)}</span>
                  </Badge>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{it.descricao}</p>
                    {proc && <p className="text-xs text-muted-foreground">{proc}</p>}
                  </div>
                  {isRisk ? (
                    <PriorityBadge total={it.total2 > 0 ? it.total2 : it.total} />
                  ) : (
                    <SignificanceBadge value={opportunitySignificance(it.vic)} full />
                  )}
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
