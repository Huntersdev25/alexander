import Link from "next/link";
import { getWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createProcess } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { FolderKanban, ChevronRight } from "lucide-react";

export default async function ProcessosPage() {
  await getWorkspace();
  const supabase = await createClient();
  const { data: processes } = await supabase
    .from("processes")
    .select("id, nome, responsavel, registro, rev, data_atualizacao")
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Processos</h1>
        <p className="text-muted-foreground">
          Cada processo agrupa os riscos e oportunidades da sua matriz FRXXXX.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Novo processo</CardTitle>
          <CardDescription>
            Identifique o processo auditado e seu responsável.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={createProcess} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nome">Processo *</Label>
              <Input id="nome" name="nome" required placeholder="Ex.: Produção / Compras" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="responsavel">Responsável</Label>
              <Input id="responsavel" name="responsavel" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="registro">Nº de registro</Label>
              <Input id="registro" name="registro" defaultValue="FRXXXX" />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="descricao">Descrição</Label>
              <Textarea id="descricao" name="descricao" />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">Criar processo</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3">
        {(processes ?? []).length === 0 && (
          <p className="text-sm text-muted-foreground">
            Nenhum processo cadastrado ainda.
          </p>
        )}
        {(processes ?? []).map((p) => (
          <Link key={p.id} href={`/app/processos/${p.id}`}>
            <Card className="transition-colors hover:border-primary">
              <CardContent className="flex items-center gap-4 p-4">
                <FolderKanban className="h-5 w-5 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.nome}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.registro} · REV {String(p.rev).padStart(2, "0")} ·{" "}
                    {p.responsavel ?? "sem responsável"} · atualizado{" "}
                    {formatDate(p.data_atualizacao)}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
