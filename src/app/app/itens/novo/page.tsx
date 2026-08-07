import Link from "next/link";
import { getWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createItem } from "../actions";
import { RiskItemForm } from "@/components/app/risk-item-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FolderPlus } from "lucide-react";

export default async function NovoItem(props: PageProps<"/app/itens/novo">) {
  await getWorkspace();
  const sp = await props.searchParams;
  const processId = typeof sp.process === "string" ? sp.process : undefined;

  const supabase = await createClient();
  const { data: processes } = await supabase
    .from("processes")
    .select("id, nome")
    .order("created_at", { ascending: false });

  // Sem processo cadastrado não há matriz onde lançar o item.
  if (!processes || processes.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cadastre um processo primeiro</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-start gap-4">
            <p className="text-sm text-muted-foreground">
              Cada matriz pertence a um processo (ex.: &ldquo;Gestão de Provedores
              Externos&rdquo;). Crie um para começar a lançar riscos e oportunidades.
            </p>
            <Link href="/app/processos">
              <Button>
                <FolderPlus className="h-4 w-4" /> Criar processo
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // O processo é um campo do próprio formulário: se vier na URL usamos ele,
  // senão o mais recente — sem tela intermediária só para escolher.
  const selecionado =
    processes.find((p) => p.id === processId)?.id ?? processes[0].id;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <div>
        <Link
          href="/app/itens"
          className="text-sm text-muted-foreground hover:underline"
        >
          ← Riscos &amp; Oportunidades
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Novo item da matriz</h1>
        <p className="text-sm text-muted-foreground">
          Preencha as seções na ordem do procedimento. Você pode salvar a qualquer
          momento e voltar depois.
        </p>
      </div>
      <RiskItemForm
        processId={selecionado}
        processes={processes}
        action={createItem}
      />
    </div>
  );
}
