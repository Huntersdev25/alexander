import { redirect } from "next/navigation";

/** Relatório de um processo = módulo Relatórios filtrado por esse processo. */
export default async function Relatorio(props: PageProps<"/app/relatorio/[id]">) {
  const { id } = await props.params;
  redirect(`/app/relatorios/pdf?processo=${encodeURIComponent(id)}`);
}
