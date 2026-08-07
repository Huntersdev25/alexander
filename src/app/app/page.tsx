import Link from "next/link";
import { getWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PriorityBadge } from "@/components/app/score-badges";
import {
  DEFAULT_RISK_BANDS,
  priorityLevel,
  opportunitySignificance,
  riskSignificance,
} from "@/domain/scoring";
import { formatDate } from "@/lib/utils";
import type { PriorityLevel } from "@/domain/types";
import { GutHeatmap } from "@/components/app/gut-heatmap";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  TrendingUp,
  ShieldAlert,
  ShieldCheck,
  Plus,
  ClipboardList,
} from "lucide-react";

export default async function Dashboard() {
  await getWorkspace();
  const supabase = await createClient();

  const { data: items } = await supabase
    .from("risk_items")
    .select(
      "id, kind, descricao, g, u, t, gut, vif, total, gut2, vif2, total2, vic, stage, process_id"
    );
  const { data: actions } = await supabase
    .from("actions")
    .select("id, descricao, prazo, status, item_id")
    .order("prazo", { ascending: true });

  const all = items ?? [];
  const riscos = all.filter((i) => i.kind === "RISCO");
  const oportunidades = all.filter((i) => i.kind === "OPORTUNIDADE");

  // Pontuação vigente de cada risco: o residual, quando já houve reavaliação.
  const vigente = (r: (typeof riscos)[number]) => (r.total2 > 0 ? r.total2 : r.total);

  // Contagem por nível de prioridade
  const counts: Record<PriorityLevel, number> = {
    NAO_SIGNIFICATIVO: 0,
    MODERADO: 0,
    ALTO: 0,
    CRITICO: 0,
  };
  for (const r of riscos) counts[priorityLevel(vigente(r)).level]++;

  const riscosSign = riscos.filter((r) =>
    r.total2 > 0
      ? riskSignificance(r.gut2, r.vif2) === "SIGN"
      : riskSignificance(r.gut, r.vif) === "SIGN"
  );

  // Riscos residuais significativos exigem ações adicionais (procedimento 3.6).
  const residuaisSign = riscos.filter(
    (r) => r.total2 > 0 && riskSignificance(r.gut2, r.vif2) === "SIGN"
  );

  const oportSign = oportunidades.filter(
    (o) => opportunitySignificance(o.vic) === "SIGN"
  ).length;

  // Ações vencidas / a vencer
  const today = new Date().toISOString().slice(0, 10);
  const pendentes = (actions ?? []).filter(
    (a) => a.status === "PENDENTE" || a.status === "EM_ANDAMENTO"
  );
  const vencidas = pendentes.filter((a) => a.prazo && a.prazo < today);

  const topRiscos = [...riscos].sort((a, b) => vigente(b) - vigente(a)).slice(0, 5);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Visão executiva da matriz de riscos e oportunidades.
          </p>
        </div>
        {/* Ação principal: abre direto o formulário completo da matriz. */}
        <Link href="/app/itens/novo">
          <Button size="lg">
            <Plus className="h-5 w-5" /> Preencher a matriz
          </Button>
        </Link>
      </div>

      {all.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <ClipboardList className="h-8 w-8 text-muted-foreground" />
            <div>
              <p className="font-semibold">Sua matriz está vazia</p>
              <p className="text-sm text-muted-foreground">
                Lance o primeiro risco ou oportunidade. O formulário traz todos os campos
                da planilha, na ordem do procedimento.
              </p>
            </div>
            <Link href="/app/itens/novo">
              <Button size="lg">
                <Plus className="h-5 w-5" /> Preencher a matriz
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi
          icon={<ShieldAlert className="h-5 w-5" />}
          label="Riscos significativos"
          value={riscosSign.length}
          hint={`${riscos.length} risco(s) na matriz`}
          danger={riscosSign.length > 0}
        />
        <Kpi
          icon={<ShieldCheck className="h-5 w-5" />}
          label="Residuais significativos"
          value={residuaisSign.length}
          hint="exigem ações adicionais"
          danger={residuaisSign.length > 0}
        />
        <Kpi
          icon={<AlertTriangle className="h-5 w-5" />}
          label="Ações vencidas"
          value={vencidas.length}
          hint={`${pendentes.length} pendentes`}
          danger={vencidas.length > 0}
        />
        <Kpi
          icon={<TrendingUp className="h-5 w-5" />}
          label="Oportunidades significativas"
          value={oportSign}
          hint={`${oportunidades.length} no total`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Mapa de calor */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Mapa de calor GUT</CardTitle>
          </CardHeader>
          <CardContent>
            <GutHeatmap riscos={riscos.map((r) => ({ g: r.g, u: r.u }))} />
            <div className="mt-4 flex flex-wrap gap-3">
              {DEFAULT_RISK_BANDS.map((b) => (
                <span key={b.level} className="flex items-center gap-1.5 text-xs">
                  <span
                    className="inline-block h-3 w-3 rounded-sm"
                    style={{ backgroundColor: b.color }}
                  />
                  {b.label} ({counts[b.level]})
                </span>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Faixas sobre a pontuação total do risco (GxUxT + VIF). A fronteira
              &ldquo;Não Significativo → Moderado&rdquo; é o limiar oficial de 72 do
              procedimento.
            </p>
          </CardContent>
        </Card>

        {/* Top riscos */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Riscos prioritários</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {topRiscos.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum risco avaliado.</p>
            )}
            {topRiscos.map((r) => (
              <Link
                key={r.id}
                href={`/app/itens/${r.id}`}
                className="flex items-center gap-3 rounded-md border border-border p-2.5 hover:border-primary"
              >
                <span className="min-w-0 flex-1 truncate text-sm">{r.descricao}</span>
                <PriorityBadge total={vigente(r)} />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Prazos */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Prazos de ações (vencidas e a vencer)
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {pendentes.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhuma ação pendente.</p>
          )}
          {pendentes.slice(0, 10).map((a) => {
            const overdue = a.prazo && a.prazo < today;
            return (
              <Link
                key={a.id}
                href={`/app/itens/${a.item_id}`}
                className="flex items-center gap-3 rounded-md border border-border p-2.5 text-sm hover:border-primary"
              >
                <span className="min-w-0 flex-1 truncate">{a.descricao}</span>
                <Badge
                  className={
                    overdue
                      ? "bg-[#fee2e2] text-[#991b1b]"
                      : "bg-muted text-muted-foreground"
                  }
                >
                  {overdue ? "Vencida" : "A vencer"} · {formatDate(a.prazo)}
                </Badge>
              </Link>
            );
          })}
          <p className="mt-1 text-xs text-muted-foreground">
            No ambiente com backend, estes prazos disparam notificações por e-mail
            (Resend) via cron.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function Kpi({
  icon,
  label,
  value,
  hint,
  danger,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  hint?: string;
  danger?: boolean;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-1 p-4">
        <div className={danger ? "text-destructive" : "text-primary"}>{icon}</div>
        <span className="text-2xl font-bold">{value}</span>
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </CardContent>
    </Card>
  );
}
