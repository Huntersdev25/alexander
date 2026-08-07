import Link from "next/link";
import { notFound } from "next/navigation";
import { getWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { updateItem } from "../../actions";
import { RiskItemForm } from "@/components/app/risk-item-form";

export default async function EditItem(props: PageProps<"/app/itens/[id]/editar">) {
  const { id } = await props.params;
  await getWorkspace();
  const supabase = await createClient();
  const { data: item } = await supabase
    .from("risk_items")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!item) notFound();

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <div>
        <Link href={`/app/itens/${id}`} className="text-sm text-muted-foreground hover:underline">
          ← Voltar ao item
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Editar item da matriz</h1>
      </div>
      <RiskItemForm processId={item.process_id} action={updateItem} item={item} />
    </div>
  );
}
