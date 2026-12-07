import Link from "next/link";
import { getWorkspace } from "@/lib/auth";
import { loadCadastros } from "@/lib/cadastros";
import { getNextSeq, getOrgCriteria } from "@/lib/criteria-server";
import { createItem } from "../actions";
import { RiskItemForm } from "@/components/app/risk-item-form";

export default async function NovoItem(props: PageProps<"/app/itens/novo">) {
  const { org, label } = await getWorkspace();
  const sp = await props.searchParams;
  const processId = typeof sp.process === "string" ? sp.process : undefined;

  const [cadastros, { criteria, customized }, nextSeq] = await Promise.all([
    loadCadastros(org.id),
    getOrgCriteria(org.id),
    getNextSeq(org.id),
  ]);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <div>
        <Link href="/app/itens" className="text-sm text-muted-foreground hover:underline">
          ← Riscos e Oportunidades
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Novo item da matriz</h1>
        <p className="text-sm text-muted-foreground">
          Os campos vêm do módulo Cadastro. Se faltar algum registro, use “+ Novo
          cadastro…” na própria lista. Você pode salvar a qualquer momento e voltar depois.
        </p>
      </div>
      <RiskItemForm
        action={createItem}
        defaultProcessId={processId}
        cadastros={cadastros}
        criteria={criteria}
        customized={[...customized]}
        nextSeq={nextSeq}
        usuario={label}
      />
    </div>
  );
}
