import Link from "next/link";
import { getWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadCadastros } from "@/lib/cadastros";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PriorityBadge } from "@/components/app/score-badges";
import { GutHeatmap } from "@/components/app/gut-heatmap";
import { BarChart } from "@/components/app/bar-chart";
import {
  DEFAULT_RISK_BANDS,
  priorityLevel,
  opportunitySignificance,
  riskSignificance,
} from "@/domain/scoring";
import { itemCode, type PriorityLevel } from "@/domain/types";
import { antesDepois, contarPor, DIMENSOES, SERIES_RO } from "@/lib/charts";
import { DEFAULT_WIDGETS, WIDGETS, isWidget, type WidgetId } from "@/lib/dashboard";
import { saveDashboard } from "./dashboard-actions";
import { formatDate } from "@/lib/utils";
import type { RiskItem } from "@/lib/types/database";
import {
  AlertTriangle,
  TrendingUp,
  ShieldAlert,
  ShieldCheck,
  Plus,
  ClipboardList,
  Settings2,
} from "lucide-react";

export default async function Dashboard() {
  const { org, membership, label } = await getWorkspace();
  const supabase = await createClient();

  const [{ data: items }, { data: actions }, { data: pref }, cad] = await Promise.all([
    supabase.from("risk_items").select("*").eq("org_id", org.id),
    supabase
      .from("actions")
      .select("id, descricao, prazo, status, item_id")
      .eq("org_id", org.id)
      .order("prazo", { ascending: true }),
    membership
      ? supabase
          .from("user_preferences")
          .select("dashboard_widgets")
          .eq("membership_id", membership.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    loadCadastros(org.id),
  ]);

  // Preferências do usuário atual; sem preferência salva, o conjunto padrão.
  const ativos = new Set<WidgetId>(
    pref ? pref.dashboard_widgets.filter(isWidget) : DEFAULT_WIDGETS
  );
  const ver = (id: WidgetId) => ativos.has(id);

  const all = (items ?? []) as RiskItem[];
  const riscos = all.filter((i) => i.kind === "RISCO");
  const oportunidades = all.filter((i) => i.kind === "OPORTUNIDADE");

  // Pontuação vigente de cada risco: o residual, quando já houve reavaliação.
  const vigente = (r: RiskItem) => (r.total2 > 0 ? r.total2 : r.total);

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

  const today = new Date().toISOString().slice(0, 10);
  const pendentes = (actions ?? []).filter(
    (a) => a.status === "PENDENTE" || a.status === "EM_ANDAMENTO"
  );
  const vencidas = pendentes.filter((a) => a.prazo && a.prazo < today);

  const topRiscos = [...riscos].sort((a, b) => vigente(b) - vigente(a)).slice(0, 5);
  const recentes = [...all]
    .sort((a, b) => (b.revisado_em ?? b.updated_at).localeCompare(a.revisado_em ?? a.updated_at))
    .slice(0, 6);

  const kpis = (["kpi_riscos_sign", "kpi_residuais", "kpi_acoes_vencidas", "kpi_oport_sign"] as const).filter(ver);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Visão de {label}.</p>
        </div>
        <Link href="/app/itens/novo">
          <Button size="lg">
            <Plus className="h-5 w-5" /> Novo Item da Matriz
          </Button>
        </Link>
      </div>

      {/* Personalização — preferências do usuário atual */}
      <details className="rounded-lg border border-border bg-card">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium">
          <Settings2 className="h-4 w-4" /> Personalizar meu dashboard
        </summary>
        <form action={saveDashboard} className="flex flex-col gap-4 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">
            Escolha o que aparece ao entrar na ferramenta. A escolha vale só para {label}.
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {WIDGETS.map((w) => (
              <label key={w.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="widgets"
                  value={w.id}
                  defaultChecked={ativos.has(w.id)}
                  className="h-4 w-4"
                />
                {w.label}
              </label>
            ))}
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm">Salvar preferências</Button>
            <Button type="submit" size="sm" variant="ghost" name="restaurar" value="1">
              Restaurar padrão
            </Button>
          </div>
        </form>
      </details>

      {all.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <ClipboardList className="h-8 w-8 text-muted-foreground" />
            <div>
              <p className="font-semibold">Sua matriz está vazia</p>
              <p className="text-sm text-muted-foreground">
                Faça os cadastros básicos (área, processo, partes interessadas…) e lance o
                primeiro risco ou oportunidade.
              </p>
            </div>
            <Link href="/app/cadastro">
              <Button size="lg">Ir para o Cadastro</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {ativos.size === 0 && (
        <p className="text-sm text-muted-foreground">
          Nenhum bloco selecionado. Use “Personalizar meu dashboard” para escolher.
        </p>
      )}

      {kpis.length > 0 && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {ver("kpi_riscos_sign") && (
            <Kpi
              icon={<ShieldAlert className="h-5 w-5" />}
              label="Riscos significativos"
              value={riscosSign.length}
              hint={`${riscos.length} risco(s) na matriz`}
              danger={riscosSign.length > 0}
            />
          )}
          {ver("kpi_residuais") && (
            <Kpi
              icon={<ShieldCheck className="h-5 w-5" />}
              label="Residuais significativos"
              value={residuaisSign.length}
              hint="exigem ações adicionais"
              danger={residuaisSign.length > 0}
            />
          )}
          {ver("kpi_acoes_vencidas") && (
            <Kpi
              icon={<AlertTriangle className="h-5 w-5" />}
              label="Ações vencidas"
              value={vencidas.length}
              hint={`${pendentes.length} pendentes`}
              danger={vencidas.length > 0}
            />
          )}
          {ver("kpi_oport_sign") && (
            <Kpi
              icon={<TrendingUp className="h-5 w-5" />}
              label="Oportunidades significativas"
              value={oportSign}
              hint={`${oportunidades.length} no total`}
            />
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {ver("heatmap") && (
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
        )}

        {ver("top_riscos") && (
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
                  <span className="font-mono text-xs text-muted-foreground">{itemCode(r.kind, r.seq)}</span>
                  <span className="min-w-0 flex-1 truncate text-sm">{r.descricao}</span>
                  <PriorityBadge total={vigente(r)} />
                </Link>
              ))}
            </CardContent>
          </Card>
        )}

        {ver("por_area") && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Itens por área</CardTitle>
            </CardHeader>
            <CardContent>
              <BarChart
                series={SERIES_RO}
                data={contarPor(DIMENSOES.find((d) => d.key === "area")!, all, cad, true)}
              />
            </CardContent>
          </Card>
        )}

        {ver("antes_depois") && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Riscos: avaliação × reavaliação</CardTitle>
            </CardHeader>
            <CardContent>
              <BarChart
                series={["Avaliação inicial", "Reavaliação (residual)"]}
                data={antesDepois(all)}
                unit="pontos"
                vazio="Nenhum risco reavaliado ainda."
              />
            </CardContent>
          </Card>
        )}

        {ver("recentes") && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Últimas revisões/atualizações</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {recentes.map((r) => (
                <Link
                  key={r.id}
                  href={`/app/itens/${r.id}`}
                  className="flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-md border border-border p-2.5 text-sm hover:border-primary"
                >
                  <span className="font-mono text-xs text-muted-foreground">{itemCode(r.kind, r.seq)}</span>
                  <span className="min-w-0 flex-1 truncate">{r.descricao}</span>
                  <span className="text-xs text-muted-foreground">
                    {r.revisado_por ?? "—"} · {formatDate(r.revisado_em ?? r.updated_at)}
                  </span>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      {ver("prazos") && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Prazos de ações (vencidas e a vencer)</CardTitle>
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
                      overdue ? "bg-[#fee2e2] text-[#991b1b]" : "bg-muted text-muted-foreground"
                    }
                  >
                    {overdue ? "Vencida" : "A vencer"} · {formatDate(a.prazo)}
                  </Badge>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      )}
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
