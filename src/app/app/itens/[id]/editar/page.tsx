import Link from "next/link";
import { notFound } from "next/navigation";
import { getWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadCadastros } from "@/lib/cadastros";
import { getNextSeq, getOrgCriteria } from "@/lib/criteria-server";
import { itemLabel } from "@/domain/types";
import { updateItem } from "../../actions";
import { RiskItemForm } from "@/components/app/risk-item-form";

export default async function EditItem(props: PageProps<"/app/itens/[id]/editar">) {
  const { id } = await props.params;
  const { org, label } = await getWorkspace();
  const supabase = await createClient();
  const { data: item } = await supabase
    .from("risk_items")
    .select("*")
    .eq("id", id)
    .eq("org_id", org.id)
    .maybeSingle();
  if (!item) notFound();

  const [cadastros, { criteria, customized }, nextSeq] = await Promise.all([
    loadCadastros(org.id),
    getOrgCriteria(org.id),
    getNextSeq(org.id),
  ]);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <div>
        <Link href={`/app/itens/${id}`} className="text-sm text-muted-foreground hover:underline">
          ← Voltar ao item
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">
          Revisar {itemLabel(item.kind, item.seq)}
        </h1>
      </div>
      <RiskItemForm
        action={updateItem}
        item={item}
        cadastros={cadastros}
        criteria={criteria}
        customized={[...customized]}
        nextSeq={nextSeq}
        usuario={label}
      />
    </div>
  );
}
