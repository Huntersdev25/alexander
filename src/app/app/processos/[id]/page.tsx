import Link from "next/link";
import { notFound } from "next/navigation";
import { getWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addRevision } from "../actions";
import { deleteCadastro } from "../../cadastro/actions";
import { itemCode } from "@/domain/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SignificanceBadge, PriorityBadge } from "@/components/app/score-badges";
import { opportunitySignificance } from "@/domain/scoring";
import { formatDate } from "@/lib/utils";
import { FileDown, Plus, Pencil, Trash2, Table2 } from "lucide-react";

export default async function ProcessDetail(props: PageProps<"/app/processos/[id]">) {
  const { id } = await props.params;
  const { org } = await getWorkspace();
  const supabase = await createClient();

  const { data: process } = await supabase
    .from("processes")
    .select("*")
    .eq("id", id)
    .eq("org_id", org.id)
    .maybeSingle();

  if (!process) notFound();

  const { data: area } = process.area_id
    ? await supabase.from("areas").select("*").eq("id", process.area_id).maybeSingle()
    : { data: null };

  const [{ data: items }, { data: revisions }] = await Promise.all([
    supabase
      .from("risk_items")
      .select("id, seq, kind, descricao, total, total2, vic, stage")
      .eq("process_id", id)
      .order("kind", { ascending: false })
      .order("seq", { ascending: true }),
    supabase
      .from("revisions")
      .select("*")
      .eq("process_id", id)
      .order("rev", { ascending: false }),
  ]);

  const nextRev = (revisions?.[0]?.rev ?? process.rev ?? -1) + 1;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/app/cadastro/processos"
            className="text-sm text-muted-foreground hover:underline"
          >
            ← Cadastro de Processo
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">{process.nome}</h1>
          <p className="text-sm text-muted-foreground">
            Área: {area?.nome ?? "—"} · Gestor: {area?.gestor ?? "—"} · Responsável:{" "}
            {process.responsavel ?? "—"} · REV {String(process.rev).padStart(2, "0")} ·
            atualizado {formatDate(process.data_atualizacao)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/app/processos/${id}/matriz`}>
            <Button variant="outline" size="sm">
              <Table2 className="h-4 w-4" /> Ver matriz
            </Button>
          </Link>
          <Link href={`/app/relatorios/pdf?processo=${id}`} target="_blank">
            <Button variant="outline" size="sm">
              <FileDown className="h-4 w-4" /> Relatório PDF
            </Button>
          </Link>
          <Link href={`/app/cadastro/processos/${id}`}>
            <Button variant="outline" size="sm">
              <Pencil className="h-4 w-4" /> Editar
            </Button>
          </Link>
          <Link href={`/app/itens/novo?process=${id}`}>
            <Button size="sm">
              <Plus className="h-4 w-4" /> Novo item
            </Button>
          </Link>
        </div>
      </div>

      {/* Itens */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Riscos e Oportunidades</CardTitle>
          <CardDescription>
            {items?.length ?? 0} item(ns) na matriz deste processo.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {(items ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum item ainda.{" "}
              <Link
                href={`/app/itens/novo?process=${id}`}
                className="text-primary hover:underline"
              >
                Adicionar o primeiro
              </Link>
              .
            </p>
          )}
          {(items ?? []).map((it) => {
            const isRisk = it.kind === "RISCO";
            // Se já houve reavaliação, o residual é o que importa para a priorização.
            const total = it.total2 > 0 ? it.total2 : it.total;
            return (
              <Link
                key={it.id}
                href={`/app/itens/${it.id}`}
                className="flex items-center gap-3 rounded-md border border-border p-3 transition-colors hover:border-primary"
              >
                <Badge
                  className={
                    isRisk
                      ? "bg-[#fef3c7] text-[#92400e]"
                      : "bg-[#dcfce7] text-[#166534]"
                  }
                >
                  {isRisk ? "Risco" : "Oportunidade"}
                </Badge>
                <span className="min-w-0 flex-1 truncate text-sm">
                  <span className="font-mono text-xs text-muted-foreground">
                    {itemCode(it.kind, it.seq)}
                  </span>{" "}
                  {it.descricao}
                </span>
                {isRisk ? (
                  <PriorityBadge total={total} />
                ) : (
                  <SignificanceBadge value={opportunitySignificance(it.vic)} full />
                )}
              </Link>
            );
          })}
        </CardContent>
      </Card>

      {/* Histórico de revisões */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Histórico de Revisões</CardTitle>
          <CardDescription>
            Controle de elaboração para conformidade (ISO).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {(revisions ?? []).length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-3">REV</th>
                    <th className="py-2 pr-3">Data</th>
                    <th className="py-2 pr-3">Descrição</th>
                    <th className="py-2 pr-3">Elaborador</th>
                    <th className="py-2 pr-3">Verificador</th>
                    <th className="py-2">Aprovador</th>
                  </tr>
                </thead>
                <tbody>
                  {revisions!.map((r) => (
                    <tr key={r.id} className="border-b border-border/60">
                      <td className="py-2 pr-3">{String(r.rev).padStart(2, "0")}</td>
                      <td className="py-2 pr-3">{formatDate(r.data)}</td>
                      <td className="py-2 pr-3">{r.descricao ?? "—"}</td>
                      <td className="py-2 pr-3">{r.elaborador ?? "—"}</td>
                      <td className="py-2 pr-3">{r.verificador ?? "—"}</td>
                      <td className="py-2">{r.aprovador ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <form
            action={addRevision}
            className="grid grid-cols-1 gap-3 rounded-md border border-dashed border-border p-4 sm:grid-cols-3"
          >
            <input type="hidden" name="process_id" value={id} />
            <input type="hidden" name="rev" value={nextRev} />
            <div className="flex flex-col gap-1.5 sm:col-span-3">
              <Label>Nova revisão — REV {String(nextRev).padStart(2, "0")}</Label>
              <Input name="descricao" placeholder="Descrição da revisão" />
            </div>
            <Input name="elaborador" placeholder="Elaborador" />
            <Input name="verificador" placeholder="Verificador" />
            <Input name="aprovador" placeholder="Aprovador" />
            <div className="sm:col-span-3">
              <Button type="submit" variant="secondary" size="sm">
                <Plus className="h-4 w-4" /> Registrar revisão
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <form action={deleteCadastro} className="flex justify-end">
        <input type="hidden" name="slug" value="processos" />
        <input type="hidden" name="id" value={id} />
        <Button variant="ghost" size="sm" type="submit" className="text-destructive">
          <Trash2 className="h-4 w-4" /> Excluir processo
        </Button>
      </form>
    </div>
  );
}
