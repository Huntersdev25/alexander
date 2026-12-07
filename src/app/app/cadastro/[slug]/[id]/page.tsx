import Link from "next/link";
import { notFound } from "next/navigation";
import { getWorkspace } from "@/lib/auth";
import { fieldOptions, loadCadastros, rowsFor } from "@/lib/cadastros";
import { getCadastroDef } from "@/lib/cadastro-defs";
import { addRequisito, deleteRequisito, saveCadastro } from "../../actions";
import { Aviso, CadastroFields } from "@/components/app/cadastro-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { REQUISITO_TIPO_LABELS } from "@/domain/types";
import { Plus, Trash2 } from "lucide-react";

export default async function CadastroEditar(props: PageProps<"/app/cadastro/[slug]/[id]">) {
  const { slug, id } = await props.params;
  const sp = await props.searchParams;
  const def = getCadastroDef(slug);
  if (!def) notFound();

  const { org } = await getWorkspace();
  const data = await loadCadastros(org.id);
  const row = rowsFor(def, data).find((r) => r.id === id);
  if (!row) notFound();

  const requisitos =
    def.slug === "necessidades" ? data.requisitos.filter((r) => r.necessidade_id === id) : [];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <Link href={`/app/cadastro/${def.slug}`} className="text-sm text-muted-foreground hover:underline">
          ← {def.titulo}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Editar {def.label.toLowerCase()}</h1>
      </div>

      <Aviso
        ok={sp.ok ? "Cadastro salvo." : undefined}
        erro={typeof sp.erro === "string" ? sp.erro : undefined}
      />

      <Card>
        <CardContent className="pt-5">
          <form action={saveCadastro} className="flex flex-col gap-4">
            <input type="hidden" name="slug" value={def.slug} />
            <input type="hidden" name="id" value={id} />
            <CadastroFields def={def} values={row} options={fieldOptions(def, data)} />
            <div className="flex gap-2">
              <Button type="submit">Salvar</Button>
              <Link href={`/app/cadastro/${def.slug}`}>
                <Button type="button" variant="outline">Cancelar</Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>

      {def.slug === "necessidades" && row.requisitos_vinculados === true && (
        <Card id="requisitos" className="scroll-mt-6">
          <CardHeader>
            <CardTitle className="text-base">Requisitos legais e normativos</CardTitle>
            <CardDescription>
              Cadastre os requisitos de forma individual: salve um e use “Novo Requisito” para
              o próximo.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {requisitos.map((r) => (
              <div key={r.id} className="flex items-center gap-3 rounded-md border border-border p-3 text-sm">
                <Badge className="bg-muted text-muted-foreground">{REQUISITO_TIPO_LABELS[r.tipo]}</Badge>
                <span className="min-w-0 flex-1">{r.descricao}</span>
                <form action={deleteRequisito}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="necessidade_id" value={id} />
                  <Button variant="ghost" size="sm" type="submit" className="text-destructive" title="Excluir requisito">
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Excluir requisito</span>
                  </Button>
                </form>
              </div>
            ))}

            {sp.salvo ? (
              <div className="flex items-center gap-3 rounded-md border border-[#166534]/30 bg-[#dcfce7]/50 p-3 text-sm text-[#166534]">
                <span className="flex-1">Requisito salvo.</span>
                <Link href={`/app/cadastro/necessidades/${id}#requisitos`}>
                  <Button size="sm" variant="secondary">
                    <Plus className="h-4 w-4" /> Novo Requisito
                  </Button>
                </Link>
              </div>
            ) : (
              <form
                action={addRequisito}
                className="grid grid-cols-1 gap-3 rounded-md border border-dashed border-border p-4 sm:grid-cols-4"
              >
                <input type="hidden" name="necessidade_id" value={id} />
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="req_tipo">Tipo</Label>
                  <Select id="req_tipo" name="tipo" defaultValue="LEGAL">
                    <option value="LEGAL">Legal</option>
                    <option value="NORMATIVO">Normativo</option>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-3">
                  <Label htmlFor="req_desc">Requisito</Label>
                  <Input id="req_desc" name="descricao" required placeholder="Ex.: NR-35 — Trabalho em Altura" />
                </div>
                <div className="sm:col-span-4">
                  <Button type="submit" variant="secondary" size="sm">
                    Salvar requisito
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
