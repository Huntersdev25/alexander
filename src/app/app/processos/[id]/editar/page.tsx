import Link from "next/link";
import { notFound } from "next/navigation";
import { getWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { updateProcess } from "../../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function EditProcess(props: PageProps<"/app/processos/[id]/editar">) {
  const { id } = await props.params;
  await getWorkspace();
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("processes")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <Link href={`/app/processos/${id}`} className="text-sm text-muted-foreground hover:underline">
          ← Voltar
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Editar processo</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dados do processo</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateProcess} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input type="hidden" name="id" value={id} />
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nome">Processo *</Label>
              <Input id="nome" name="nome" required defaultValue={p.nome} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="responsavel">Responsável</Label>
              <Input id="responsavel" name="responsavel" defaultValue={p.responsavel ?? ""} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="registro">Nº de registro</Label>
              <Input id="registro" name="registro" defaultValue={p.registro ?? "FRXXXX"} />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="descricao">Descrição</Label>
              <Textarea id="descricao" name="descricao" defaultValue={p.descricao ?? ""} />
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit">Salvar</Button>
              <Link href={`/app/processos/${id}`}>
                <Button type="button" variant="outline">
                  Cancelar
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
