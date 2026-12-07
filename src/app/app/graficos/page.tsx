import { getWorkspace } from "@/lib/auth";
import { describeFilters, loadReport } from "@/lib/report-server";
import { antesDepois, contarPor, DIMENSOES, SERIES_RO } from "@/lib/charts";
import { Filtros } from "@/components/app/filtros";
import { BarChart } from "@/components/app/bar-chart";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3 } from "lucide-react";

export default async function GraficosPage(props: PageProps<"/app/graficos">) {
  const sp = await props.searchParams;
  const { org } = await getWorkspace();
  const { cad, filters, rows } = await loadReport(org.id, sp);
  const items = rows.map((r) => r.item);

  const tipo = sp.grafico === "antes-depois" ? "antes-depois" : "quantidade";
  const dim = DIMENSOES.find((d) => d.key === sp.dimensao) ?? DIMENSOES[0];
  // Sem filtro de tipo, por padrão separa riscos e oportunidades em duas séries.
  const separar = !filters.tipo && sp.separar !== "0";

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Gráficos</h1>
        <p className="text-muted-foreground">
          Monte gráficos a partir da Matriz de Riscos e Oportunidades escolhendo o que
          analisar e quais itens considerar.
        </p>
      </div>

      <Card>
        <CardContent className="pt-5">
          <form method="get" className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="grafico">Gráfico</Label>
                <Select id="grafico" name="grafico" defaultValue={tipo}>
                  <option value="quantidade">Quantidade de itens por…</option>
                  <option value="antes-depois">Riscos: avaliação × reavaliação</option>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="dimensao">Agrupar por (quantidade)</Label>
                <Select id="dimensao" name="dimensao" defaultValue={dim.key}>
                  {DIMENSOES.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="separar">Séries</Label>
                <Select id="separar" name="separar" defaultValue={separar ? "1" : "0"}>
                  <option value="1">Riscos e oportunidades separados</option>
                  <option value="0">Total de itens</option>
                </Select>
              </div>
            </div>
            <Filtros f={filters} areas={cad.areas} processos={cad.processos} />
            <div>
              <Button type="submit">
                <BarChart3 className="h-4 w-4" /> Gerar gráfico
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {tipo === "antes-depois"
              ? "Pontuação dos riscos antes e depois do tratamento (GxUxT + VIF)"
              : `Quantidade de itens por ${dim.label.toLowerCase()}`}
          </CardTitle>
          <CardDescription>
            {describeFilters(filters, cad)} · {items.length} item(ns) considerados
            {tipo === "antes-depois" && " · limiar de significância: 72"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {tipo === "antes-depois" ? (
            <BarChart
              series={["Avaliação inicial", "Reavaliação (residual)"]}
              data={antesDepois(items)}
              unit="pontos"
              vazio="Nenhum risco reavaliado com os filtros escolhidos."
            />
          ) : (
            <BarChart
              series={separar ? SERIES_RO : ["Itens"]}
              data={contarPor(dim, items, cad, separar)}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
