import { redirect } from "next/navigation";

/** A edição do processo acontece no módulo Cadastro › Processo. */
export default async function EditProcess(props: PageProps<"/app/processos/[id]/editar">) {
  const { id } = await props.params;
  redirect(`/app/cadastro/processos/${id}`);
}
