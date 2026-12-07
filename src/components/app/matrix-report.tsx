import { fieldsFor, TRACE, type ReportRow } from "@/lib/report";
import { itemLabel, RISK_TREATMENT_LABELS } from "@/domain/types";
import { priorityLevel, riskSignificance, opportunitySignificance } from "@/domain/scoring";
import { formatDate } from "@/lib/utils";
import type { Organization, Process, Revision } from "@/lib/types/database";

/**
 * Relatório imprimível da Matriz de Gerenciamento de Riscos e Oportunidades.
 * Agrupa por processo (cabeçalho Área / Gestor / Processo / Responsável) e
 * exibe cada item como "Risco #01" + quadro com o risco, seguido dos campos
 * escolhidos na ordem do documento de análise.
 */
export function MatrixReport({
  org,
  rows,
  fields,
  trace,
  processoUnico,
  revisions,
  filtrosResumo,
}: {
  org: Organization;
  rows: ReportRow[];
  fields: Set<string>;
  trace: boolean;
  /** Quando o relatório é de um único processo: cabeçalho do documento. */
  processoUnico?: Process;
  revisions?: Revision[];
  filtrosResumo: string;
}) {
  // Agrupa preservando a ordem (já vem ordenado por processo).
  const grupos: { processo?: Process; rows: ReportRow[] }[] = [];
  for (const r of rows) {
    const g = grupos[grupos.length - 1];
    if (g && g.processo?.id === r.processo?.id) g.rows.push(r);
    else grupos.push({ processo: r.processo, rows: [r] });
  }

  return (
    <div className="text-[12px] text-black">
      {/* Cabeçalho do documento */}
      <div className="border border-black">
        <div className="flex items-stretch border-b border-black">
          <div className="flex flex-1 flex-col justify-center p-2">
            <p className="text-sm font-bold">{org.nome}</p>
            <p className="text-[11px]">Sistema de Gestão Integrada: {org.sgi ?? "—"}</p>
            <p className="text-[11px]">Setor responsável: {org.setor ?? "—"}</p>
          </div>
          <div className="flex w-64 flex-col justify-center border-l border-black p-2">
            {processoUnico ? (
              <>
                <p className="text-[11px]">
                  <strong>Documento:</strong> {processoUnico.registro ?? "FRXXXX"}
                </p>
                <p className="text-[11px]">
                  <strong>REV:</strong> {String(processoUnico.rev).padStart(2, "0")}
                </p>
                <p className="text-[11px]">
                  <strong>Atualização:</strong> {formatDate(processoUnico.data_atualizacao)}
                </p>
              </>
            ) : (
              <p className="text-[11px]">
                <strong>Emissão:</strong> {formatDate(new Date().toISOString())}
              </p>
            )}
          </div>
        </div>
        <div className="p-2 text-center">
          <p className="text-sm font-bold uppercase">
            Matriz de Gerenciamento de Riscos e Oportunidades
          </p>
          <p className="text-[11px]">{filtrosResumo}</p>
        </div>
      </div>

      {rows.length === 0 && (
        <p className="mt-6 text-center text-sm">Nenhum item atende aos filtros escolhidos.</p>
      )}

      {grupos.map((g) => (
        <section key={g.processo?.id ?? "sem-processo"} className="mt-4">
          <table className="w-full border-collapse border border-black text-[11px]">
            <tbody>
              <tr>
                <Cab label="Área" value={g.rows[0].area?.nome} />
                <Cab label="Gestor da Área" value={g.rows[0].area?.gestor} />
                <Cab label="Processo" value={g.processo?.nome} />
                <Cab label="Responsável pelo Processo" value={g.processo?.responsavel} />
              </tr>
            </tbody>
          </table>

          <div className="mt-3 flex flex-col gap-3">
            {g.rows.map((r) => (
              <ItemBloco key={r.item.id} row={r} fields={fields} trace={trace} />
            ))}
          </div>
        </section>
      ))}

      {revisions && revisions.length > 0 && (
        <div className="mt-4 break-inside-avoid">
          <p className="mb-1 font-bold">Histórico de Revisões</p>
          <table className="w-full border-collapse border border-black">
            <thead>
              <tr className="bg-gray-100">
                {["REV", "Data", "Descrição", "Elaborador", "Verificador", "Aprovador"].map((h) => (
                  <th key={h} className="border border-black px-1 py-0.5 text-left">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {revisions.map((rv) => (
                <tr key={rv.id}>
                  <td className="border border-black px-1 py-0.5">{String(rv.rev).padStart(2, "0")}</td>
                  <td className="border border-black px-1 py-0.5">{formatDate(rv.data)}</td>
                  <td className="border border-black px-1 py-0.5">{rv.descricao ?? "—"}</td>
                  <td className="border border-black px-1 py-0.5">{rv.elaborador ?? "—"}</td>
                  <td className="border border-black px-1 py-0.5">{rv.verificador ?? "—"}</td>
                  <td className="border border-black px-1 py-0.5">{rv.aprovador ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Critérios de significância aplicados */}
      <div className="mt-4 break-inside-avoid border border-black p-2 text-[10px]">
        <p className="font-bold">Critérios de significância</p>
        <p>
          <strong>Riscos:</strong> significância = (GxUxT) + VIF, onde VIF = Custo do Risco ×
          Lucro Cessante × Investimento na Ação. Resultado ≥ 72 → Significativo; abaixo de 72
          → Não Significativo.
        </p>
        <p>
          <strong>Oportunidades:</strong> significância = VxIxC (Viabilidade × Impacto ×
          Custo). Resultado ≥ 81 → Significativa; abaixo de 81 → Não Significativa.
        </p>
        <p>
          <strong>Opções para abordar riscos:</strong>{" "}
          {Object.entries(RISK_TREATMENT_LABELS)
            .map(([k, label]) => `${k} = ${label}`)
            .join("; ")}
          .
        </p>
      </div>

      <p className="mt-6 text-center text-[10px] text-gray-500">
        Documento gerado pelo Sistema de Gestão de Riscos e Oportunidades —{" "}
        {formatDate(new Date().toISOString())}
      </p>
    </div>
  );
}

function Cab({ label, value }: { label: string; value?: string | null }) {
  return (
    <td className="border border-black px-1 py-0.5 align-top">
      <span className="block text-[9px] font-semibold uppercase text-gray-600">{label}</span>
      {value ?? "—"}
    </td>
  );
}

function ItemBloco({
  row,
  fields,
  trace,
}: {
  row: ReportRow;
  fields: Set<string>;
  trace: boolean;
}) {
  const i = row.item;
  const isRisk = i.kind === "RISCO";
  const linhas = fieldsFor(i.kind, fields)
    .map((f) => ({ key: f.key, label: f.label(i.kind), value: f.value(row) }))
    .filter((l) => l.value);

  return (
    <div className="break-inside-avoid border border-black">
      {/* "Risco #01" + quadro com o risco (sem rótulo), como pedido */}
      <div className="flex items-stretch gap-2 bg-gray-100 p-1.5">
        <span className="flex shrink-0 items-center px-1 font-bold">{itemLabel(i.kind, i.seq)}</span>
        <span className="flex flex-1 items-center border border-black bg-white px-2 py-1 font-semibold">
          {i.descricao}
        </span>
        <span className="flex shrink-0 items-center px-1 text-[10px]">
          {isRisk
            ? i.total > 0
              ? `GxUxT + VIF = ${i.total} (${priorityLevel(i.total).label}) · ${riskSignificance(i.gut, i.vif)}`
              : "Não avaliado"
            : i.vic > 0
              ? `VxIxC = ${i.vic} · ${opportunitySignificance(i.vic)}`
              : "Não avaliada"}
        </span>
      </div>
      <table className="w-full border-collapse">
        <tbody>
          {linhas.map((l) => (
            <tr key={l.key} className="align-top">
              <td className="w-52 border border-black bg-gray-50 px-1 py-0.5 font-semibold">
                {l.label}
              </td>
              <td className="border border-black px-1 py-0.5 whitespace-pre-wrap">{l.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {trace && (
        <table className="w-full border-collapse text-[10px]">
          <tbody>
            <tr>
              {Object.values(TRACE).map((t) => (
                <td key={t.label} className="w-1/3 border border-black px-1 py-0.5 align-top">
                  <span className="block font-semibold">{t.label}</span>
                  {t.value(row)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      )}
    </div>
  );
}
