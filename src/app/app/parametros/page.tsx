import { requireAdmin } from "@/lib/auth";
import { getOrgCriteria } from "@/lib/criteria-server";
import { CRITERIOS } from "@/domain/criteria";
import { saveCriterio } from "./actions";
import { Aviso } from "@/components/app/cadastro-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function ParametrosPage(props: PageProps<"/app/parametros">) {
  const sp = await props.searchParams;
  const { org } = await requireAdmin();
  const { criteria, customized } = await getOrgCriteria(org.id);
  const grupos = [...new Set(CRITERIOS.map((c) => c.grupo))];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Parâmetros de Avaliação</h1>
        <p className="text-muted-foreground">
          Exclusivo do Administrador do Sistema. Para os usuários, estes parâmetros são
          fixos. Uma alteração feita aqui vale <strong>somente para {org.nome}</strong>; os
          demais clientes continuam no padrão do procedimento.
        </p>
      </div>

      <Aviso ok={typeof sp.ok === "string" ? `Parâmetros salvos: ${sp.ok}.` : undefined} />

      {grupos.map((grupo) => (
        <section key={grupo} className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">{grupo}</h2>
          {CRITERIOS.filter((c) => c.grupo === grupo).map((def) => (
            <Card key={def.key} id={def.key} className="scroll-mt-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  {def.label}
                  {customized.has(def.key) ? (
                    <Badge className="bg-[#fef3c7] text-[#92400e]">Personalizado para este cliente</Badge>
                  ) : (
                    <Badge className="bg-muted text-muted-foreground">Padrão</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form action={saveCriterio} className="flex flex-col gap-3">
                  <input type="hidden" name="criterio" value={def.key} />
                  {criteria[def.key].map((row) => (
                    <div key={row.peso} className="grid grid-cols-[3rem_1fr] gap-3 sm:grid-cols-[3rem_16rem_1fr]">
                      <span className="flex h-10 items-center justify-center rounded-md bg-muted text-sm font-bold">
                        {row.peso}
                      </span>
                      <Input
                        name={`parametro_${row.peso}`}
                        defaultValue={row.parametro}
                        aria-label={`${def.label} — parâmetro do peso ${row.peso}`}
                        required
                      />
                      <Textarea
                        name={`descricao_${row.peso}`}
                        defaultValue={row.descricao}
                        aria-label={`${def.label} — descrição do peso ${row.peso}`}
                        className="col-span-2 min-h-[40px] sm:col-span-1"
                        required
                      />
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <Button type="submit" size="sm">Salvar para este cliente</Button>
                    {customized.has(def.key) && (
                      <Button type="submit" size="sm" variant="ghost" name="restaurar" value="1" formNoValidate>
                        Restaurar padrão
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>
          ))}
        </section>
      ))}
    </div>
  );
}
