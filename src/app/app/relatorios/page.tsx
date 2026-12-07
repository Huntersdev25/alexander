import { getWorkspace } from "@/lib/auth";
import { loadReport } from "@/lib/report-server";
import { PICKABLE } from "@/lib/report";
import { Filtros } from "@/components/app/filtros";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileDown, FileSpreadsheet, Filter } from "lucide-react";

export default async function RelatoriosPage(props: PageProps<"/app/relatorios">) {
  const sp = await props.searchParams;
  const { org } = await getWorkspace();
  const { cad, filters, rows, fields, trace } = await loadReport(org.id, sp);
  const riscos = rows.filter((r) => r.item.kind === "RISCO").length;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Relatórios</h1>
        <p className="text-muted-foreground">
          Gere o relatório em PDF ou exporte a Matriz de Riscos e Oportunidades em Excel,
          com os itens e os campos que você escolher.
        </p>
      </div>

      <form method="get" className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">1. Quais itens</CardTitle>
            <CardDescription>
              {rows.length} item(ns) com os filtros atuais — {riscos} risco(s) e{" "}
              {rows.length - riscos} oportunidade(s).
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Filtros f={filters} areas={cad.areas} processos={cad.processos} />
            <div>
              <Button type="submit" variant="outline" size="sm">
                <Filter className="h-4 w-4" /> Atualizar contagem
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">2. Quais dados</CardTitle>
            <CardDescription>
              Cada item lista os campos marcados, na ordem da matriz. Campos só de risco
              não aparecem nas oportunidades, e vice-versa.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {PICKABLE.map((f) => (
                <label key={f.key} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="campos"
                    value={f.key}
                    defaultChecked={fields.has(f.key)}
                    className="h-4 w-4"
                  />
                  {f.pick}
                </label>
              ))}
            </div>
            <label className="flex items-center gap-2 border-t border-border pt-4 text-sm">
              <input type="hidden" name="rastreabilidade" value="0" />
              <input
                type="checkbox"
                name="rastreabilidade"
                value="1"
                defaultChecked={trace}
                className="h-4 w-4"
              />
              Gestor/Responsável, Responsável pela Revisão/Atualização e Data da Última
              Atualização
            </label>
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" formAction="/app/relatorios/pdf" formTarget="_blank">
            <FileDown className="h-4 w-4" /> Gerar relatório PDF
          </Button>
          <Button type="submit" variant="outline" formAction="/app/relatorios/excel">
            <FileSpreadsheet className="h-4 w-4" /> Exportar Excel
          </Button>
        </div>
      </form>
    </div>
  );
}
