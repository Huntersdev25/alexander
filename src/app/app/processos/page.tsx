import { redirect } from "next/navigation";

/** Processos agora são cadastrados no módulo Cadastro › Processo. */
export default function ProcessosPage() {
  redirect("/app/cadastro/processos");
}
