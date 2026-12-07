import Link from "next/link";
import { notFound } from "next/navigation";
import { getWorkspace } from "@/lib/auth";
import {
  fieldOptions,
  loadCadastros,
  responsaveisTodos,
  resumo,
  rowsFor,
} from "@/lib/cadastros";
import { getCadastroDef } from "@/lib/cadastro-defs";
import { deleteCadastro, saveCadastro } from "../actions";
import { Aviso, CadastroFields } from "@/components/app/cadastro-fields";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Pencil, Plus, Table2, Trash2, Info } from "lucide-react";

export default async function CadastroLista(props: PageProps<"/app/cadastro/[slug]">) {
  const { slug } = await props.params;
  const sp = await props.searchParams;
  const def = getCadastroDef(slug);
  if (!def) notFound();

  const { org } = await getWorkspace();
  const data = await loadCadastros(org.id);
  const rows = rowsFor(def, data);
  const options = fieldOptions(def, data);
  const title = (r: Record<string, unknown>) => String(r[def.titleField] ?? "—");

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <Link href="/app/cadastro" className="text-sm text-muted-foreground hover:underline">
          ← Cadastro
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">{def.titulo}</h1>
        <p className="text-muted-foreground">{def.intro}</p>
      </div>

      <Aviso
        ok={typeof sp.ok === "string" ? sp.ok : undefined}
        erro={typeof sp.erro === "string" ? sp.erro : undefined}
      />

      <Card>
        <details open={rows.length === 0 || typeof sp.erro === "string"} className="group">
          <summary className="flex cursor-pointer list-none items-center gap-2 p-5 font-semibold">
            <Plus className="h-4 w-4" /> Novo cadastro
          </summary>
          <CardContent className="flex flex-col gap-4">
            <form action={saveCadastro} className="flex flex-col gap-4">
              <input type="hidden" name="slug" value={def.slug} />
              <CadastroFields def={def} options={options} />
              <div>
                <Button type="submit">Salvar</Button>
              </div>
            </form>
            {def.notas?.map((n) => (
              <p key={n} className="flex gap-2 rounded-md bg-muted p-3 text-xs text-muted-foreground">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> <span><strong>Nota:</strong> {n}</span>
              </p>
            ))}
          </CardContent>
        </details>
      </Card>

      <div className="flex flex-col gap-2">
        {rows.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhum registro cadastrado ainda.</p>
        )}
        {rows.map((r) => (
          <Card key={r.id}>
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{title(r)}</p>
                <p className="text-xs text-muted-foreground">{resumo(def, r, data)}</p>
              </div>
              {def.slug === "processos" && (
                <Link href={`/app/processos/${r.id}`}>
                  <Button variant="outline" size="sm">
                    <Table2 className="h-4 w-4" /> Matriz e revisões
                  </Button>
                </Link>
              )}
              <Link href={`/app/cadastro/${def.slug}/${r.id}`}>
                <Button variant="outline" size="sm">
                  <Pencil className="h-4 w-4" /> Editar
                </Button>
              </Link>
              <form action={deleteCadastro}>
                <input type="hidden" name="slug" value={def.slug} />
                <input type="hidden" name="id" value={r.id} />
                <Button variant="ghost" size="sm" type="submit" className="text-destructive" title="Excluir">
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Excluir {title(r)}</span>
                </Button>
              </form>
            </CardContent>
          </Card>
        ))}
      </div>

      {def.slug === "responsaveis" && <ResponsaveisAutomaticos data={data} />}
    </div>
  );
}

function ResponsaveisAutomaticos({ data }: { data: Awaited<ReturnType<typeof loadCadastros>> }) {
  const auto = responsaveisTodos(data).filter((r) => r.origem !== "MANUAL");
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Incluídos automaticamente</CardTitle>
        <CardDescription>
          Gestores de Área e Responsáveis por Processo. Para alterá-los, edite a área ou o
          processo.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {auto.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhum gestor ou responsável cadastrado.</p>
        )}
        {auto.map((r) => (
          <div key={r.key} className="flex flex-wrap items-center gap-3 rounded-md border border-border p-3 text-sm">
            <span className="min-w-0 flex-1">
              <span className="font-medium">{r.nome}</span>
              {r.cargo && <span className="text-muted-foreground"> · {r.cargo}</span>}
            </span>
            <Badge className="bg-muted text-muted-foreground">
              {r.origem === "GESTOR_AREA" ? `Gestor da Área ${r.vinculo}` : `Responsável pelo Processo ${r.vinculo}`}
            </Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
