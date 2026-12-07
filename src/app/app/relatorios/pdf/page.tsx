import { getWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { describeFilters, loadReport } from "@/lib/report-server";
import { MatrixReport } from "@/components/app/matrix-report";
import { PrintButton } from "@/components/app/print-button";

/** Pré-visualização imprimível — "Imprimir / Salvar PDF" gera o arquivo. */
export default async function RelatorioPdf(props: PageProps<"/app/relatorios/pdf">) {
  const sp = await props.searchParams;
  const { org } = await getWorkspace();
  const { cad, filters, rows, fields, trace } = await loadReport(org.id, sp);

  const processoUnico = filters.processo
    ? cad.processos.find((p) => p.id === filters.processo)
    : undefined;
  let revisions = undefined;
  if (processoUnico) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("revisions")
      .select("*")
      .eq("process_id", processoUnico.id)
      .order("rev", { ascending: true });
    revisions = data ?? [];
  }

  return (
    <div className="mx-auto max-w-5xl bg-white p-2 print:max-w-none print:p-0">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <h1 className="text-lg font-bold">Pré-visualização do relatório</h1>
        <PrintButton />
      </div>
      <MatrixReport
        org={org}
        rows={rows}
        fields={fields}
        trace={trace}
        processoUnico={processoUnico}
        revisions={revisions}
        filtrosResumo={describeFilters(filters, cad)}
      />
    </div>
  );
}
