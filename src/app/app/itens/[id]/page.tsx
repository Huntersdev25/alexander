import Link from "next/link";
import { notFound } from "next/navigation";
import { getWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addAction, deleteItem, setActionStatus } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PriorityBadge, SignificanceBadge, ScorePill } from "@/components/app/score-badges";
import {
  compareReassessment,
  opportunitySignificance,
  riskSignificance,
} from "@/domain/scoring";
import {
  EFICACIA_LABELS,
  FREQUENCIA_LABELS,
  ORIGEM_LABELS,
  RISK_TREATMENT_LABELS,
  itemCode,
} from "@/domain/types";
import { loadCadastros, responsaveisTodos } from "@/lib/cadastros";
import { formatDate } from "@/lib/utils";
import type { ActionStatus, MonitoramentoFrequencia } from "@/lib/types/database";
import { Pencil, Trash2, Plus } from "lucide-react";

const STATUS_LABEL: Record<ActionStatus, string> = {
  PENDENTE: "Pendente",
  EM_ANDAMENTO: "Em andamento",
  CONCLUIDA: "Concluída",
  CANCELADA: "Cancelada",
};

/** Bloco de leitura de uma avaliação de risco: GUT + VIF + total + significância. */
function AvaliacaoCard({
  title,
  g,
  u,
  t,
  gut,
  cr,
  lc,
  ia,
  vif,
  total,
}: {
  title: string;
  g: number | null;
  u: number | null;
  t: number | null;
  gut: number;
  cr: number | null;
  lc: number | null;
  ia: number | null;
  vif: number;
  total: number;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          {title}
          <span className="flex items-center gap-2">
            <PriorityBadge total={total} />
            <SignificanceBadge value={riskSignificance(gut, vif)} />
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <ScorePill label="G" value={g ?? "—"} />
          <ScorePill label="U" value={u ?? "—"} />
          <ScorePill label="T" value={t ?? "—"} />
          <ScorePill label="GxUxT" value={gut} title="Máximo 125" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ScorePill label="CR" value={cr ?? "—"} title="Custo do Risco" />
          <ScorePill label="LC" value={lc ?? "—"} title="Lucro Cessante" />
          <ScorePill label="IA" value={ia ?? "—"} title="Investimento na Ação" />
          <ScorePill label="VIF" value={vif} title="CR × LC × IA — máximo 125" />
        </div>
        <p className="text-sm text-muted-foreground">
          GxUxT + VIF ={" "}
          <span className="font-semibold text-foreground">{total}</span> — significativo
          quando ≥ 72.
        </p>
      </CardContent>
    </Card>
  );
}

const freq = (f: MonitoramentoFrequencia | null) => (f ? FREQUENCIA_LABELS[f] : null);

function Field({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="text-sm whitespace-pre-wrap">{value}</span>
    </div>
  );
}

export default async function ItemDetail(props: PageProps<"/app/itens/[id]">) {
  const { id } = await props.params;
  const { org } = await getWorkspace();
  const supabase = await createClient();

  const { data: item } = await supabase
    .from("risk_items")
    .select("*")
    .eq("id", id)
    .eq("org_id", org.id)
    .maybeSingle();
  if (!item) notFound();

  const [cad, { data: actions }] = await Promise.all([
    loadCadastros(org.id),
    supabase
      .from("actions")
      .select("*")
      .eq("item_id", id)
      .order("prazo", { ascending: true, nullsFirst: false }),
  ]);
  const process = cad.processos.find((p) => p.id === item.process_id);
  const area = cad.areas.find((a) => a.id === (item.area_id ?? process?.area_id));
  const responsaveis = responsaveisTodos(cad);

  const isRisk = item.kind === "RISCO";
  const delta =
    isRisk && item.total > 0 && item.total2 > 0
      ? compareReassessment(
          { gut: item.gut, vif: item.vif },
          { gut: item.gut2, vif: item.vif2 }
        )
      : null;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href={`/app/processos/${item.process_id}`}
            className="text-sm text-muted-foreground hover:underline"
          >
            ← {process?.nome ?? "Processo"}
          </Link>
          <div className="flex items-center gap-2">
            <Badge className="bg-muted font-mono text-foreground">{itemCode(item.kind, item.seq)}</Badge>
            <Badge
              className={
                isRisk ? "bg-[#fef3c7] text-[#92400e]" : "bg-[#dcfce7] text-[#166534]"
              }
            >
              {isRisk ? "Risco" : "Oportunidade"}
            </Badge>
            {isRisk ? (
              <>
                <PriorityBadge total={item.total} />
                <SignificanceBadge value={riskSignificance(item.gut, item.vif)} />
              </>
            ) : (
              <SignificanceBadge value={opportunitySignificance(item.vic)} full />
            )}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">{item.descricao}</h1>
          <p className="text-xs text-muted-foreground">
            Última revisão/atualização: {item.revisado_por ?? "—"} em{" "}
            {formatDate(item.revisado_em ?? item.updated_at)}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/app/itens/${id}/editar`}>
            <Button variant="outline" size="sm" title="Editar para revisar o item">
              <Pencil className="h-4 w-4" /> Editar
            </Button>
          </Link>
        </div>
      </div>

      <Card>
        <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-4">
          <Field label="Área" value={area?.nome ?? "—"} />
          <Field label="Gestor de Área" value={area?.gestor ?? "—"} />
          <Field label="Processo" value={process?.nome ?? "—"} />
          <Field label="Responsável pelo Processo" value={process?.responsavel ?? "—"} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Identificação e Contexto</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label={item.kind === "RISCO" ? "Descrição do Risco" : "Descrição da Oportunidade"}
            value={item.descricao_detalhe}
          />
          <Field label="Efeito" value={item.efeito} />
          <Field
            label="Origem"
            value={item.origem ? `${item.origem} · ${ORIGEM_LABELS[item.origem]}` : null}
          />
          <Field label="Partes Interessadas" value={item.partes_interessadas} />
          <Field label="Necessidades / Expectativas" value={item.necessidades} />
          <Field label="Fator ou Questão" value={item.fator_questao} />
        </CardContent>
      </Card>

      {isRisk ? (
        <>
          <AvaliacaoCard
            title="Avaliação do Risco"
            g={item.g}
            u={item.u}
            t={item.t}
            gut={item.gut}
            cr={item.cr}
            lc={item.lc}
            ia={item.ia}
            vif={item.vif}
            total={item.total}
          />

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tratamento</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Opção"
                value={
                  item.treatment_option
                    ? `${item.treatment_option} · ${RISK_TREATMENT_LABELS[item.treatment_option]}`
                    : null
                }
              />
              <div />
              <Field label="Ações de prevenção" value={item.acoes_prevencao} />
              <Field label="Ações de mitigação" value={item.acoes_mitigacao} />
              <Field label="Método/Ferramenta de Monitoramento" value={item.monitoramento_metodo} />
              <Field label="Frequência de Monitoramento" value={freq(item.monitoramento_frequencia)} />
            </CardContent>
          </Card>

          {item.total2 > 0 && (
            <>
              <AvaliacaoCard
                title="Reavaliação do Risco"
                g={item.g2}
                u={item.u2}
                t={item.t2}
                gut={item.gut2}
                cr={item.cr2}
                lc={item.lc2}
                ia={item.ia2}
                vif={item.vif2}
                total={item.total2}
              />

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Tratamento do Risco Residual</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  {delta && (
                    <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-muted p-3 text-sm">
                      <ScorePill label="Antes" value={delta.before} />
                      <span>→</span>
                      <ScorePill label="Depois" value={delta.after} />
                      <span
                        className={
                          delta.improved
                            ? "font-semibold text-[#166534]"
                            : "font-semibold text-destructive"
                        }
                      >
                        {delta.improved ? "▼" : "▲"} {Math.abs(Math.round(delta.percent))}%
                      </span>
                    </div>
                  )}
                  {delta?.requiresAdditionalActions && !item.acoes_adicionais && (
                    <p className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                      O risco residual permanece SIGNIFICATIVO e não há ações adicionais
                      registradas (procedimento item 3.6).
                    </p>
                  )}
                  <Field label="Ações Adicionais" value={item.acoes_adicionais} />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Método/Ferramenta de Monitoramento" value={item.monitoramento_metodo2} />
                    <Field label="Frequência de Monitoramento" value={freq(item.monitoramento_frequencia2)} />
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-base">
              Avaliação da Oportunidade (VIC)
              <SignificanceBadge value={opportunitySignificance(item.vic)} full />
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <ScorePill label="V" value={item.v ?? "—"} />
              <ScorePill label="I" value={item.i ?? "—"} />
              <ScorePill label="C" value={item.c ?? "—"} />
              <ScorePill label="VxIxC" value={item.vic} title="Significativa quando ≥ 81" />
            </div>
            <Field label="Ações para Captar a Oportunidade" value={item.acoes_captacao} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Método/Ferramenta de Monitoramento" value={item.monitoramento_metodo} />
              <Field label="Frequência de Monitoramento" value={freq(item.monitoramento_frequencia)} />
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Avaliação da Eficácia</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Field
            label="Resultado"
            value={
              item.avaliacao_eficacia ? EFICACIA_LABELS[item.avaliacao_eficacia] : null
            }
          />
          <Field label="Justificativa / evidência" value={item.eficacia_observacao} />
        </CardContent>
      </Card>

      {/* Ações com prazo */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ações e Prazos</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {(actions ?? []).map((a) => (
            <div
              key={a.id}
              className="flex flex-wrap items-center gap-3 rounded-md border border-border p-3 text-sm"
            >
              <span className="min-w-0 flex-1">{a.descricao}</span>
              {a.responsavel && (
                <span className="text-muted-foreground">{a.responsavel}</span>
              )}
              <span className="text-muted-foreground">{formatDate(a.prazo)}</span>
              <form action={setActionStatus} className="flex items-center gap-2">
                <input type="hidden" name="id" value={a.id} />
                <input type="hidden" name="item_id" value={id} />
                <Select name="status" defaultValue={a.status} className="h-8 text-xs">
                  {Object.entries(STATUS_LABEL).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </Select>
                <Button type="submit" size="sm" variant="outline">
                  OK
                </Button>
              </form>
            </div>
          ))}

          <form
            action={addAction}
            className="grid grid-cols-1 gap-3 rounded-md border border-dashed border-border p-4 sm:grid-cols-4"
          >
            <input type="hidden" name="item_id" value={id} />
            <Input name="descricao" placeholder="Descrição da ação" required className="sm:col-span-2" aria-label="Descrição da ação" />
            <Input name="responsavel" placeholder="Responsável" list="responsaveis" aria-label="Responsável" />
            <datalist id="responsaveis">
              {responsaveis.map((r) => (
                <option key={r.key} value={r.nome}>
                  {r.cargo ?? ""}
                </option>
              ))}
            </datalist>
            <Input name="prazo" type="date" aria-label="Prazo" />
            <div className="sm:col-span-4">
              <Button type="submit" variant="secondary" size="sm">
                <Plus className="h-4 w-4" /> Adicionar ação
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <form action={deleteItem} className="flex justify-end">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="process_id" value={item.process_id} />
        <Button variant="ghost" size="sm" type="submit" className="text-destructive">
          <Trash2 className="h-4 w-4" /> Excluir item
        </Button>
      </form>
    </div>
  );
}
