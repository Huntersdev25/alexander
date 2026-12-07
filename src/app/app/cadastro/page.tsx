import Link from "next/link";
import { getWorkspace } from "@/lib/auth";
import { loadCadastros, rowsFor } from "@/lib/cadastros";
import { CADASTROS } from "@/lib/cadastro-defs";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronRight } from "lucide-react";

export default async function CadastroIndex() {
  const { org } = await getWorkspace();
  const data = await loadCadastros(org.id);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Cadastro</h1>
        <p className="text-muted-foreground">
          Pré-cadastro dos dados usados nas Matrizes de Riscos e Oportunidades. No
          lançamento de um item, estes registros aparecem nas listas suspensas.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {CADASTROS.map((def) => {
          const n = rowsFor(def, data).length;
          return (
            <Link key={def.slug} href={`/app/cadastro/${def.slug}`}>
              <Card className="h-full transition-colors hover:border-primary">
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{def.titulo}</p>
                    <p className="text-xs text-muted-foreground">{def.intro}</p>
                  </div>
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">
                    {n}
                  </span>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
