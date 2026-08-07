import { notFound } from "next/navigation";
import { getWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PrintButton } from "@/components/app/print-button";
import {
  opportunitySignificance,
  priorityLevel,
  riskSignificance,
  compareReassessment,
} from "@/domain/scoring";
import {
  EFICACIA_LABELS,
  ORIGEM_LABELS,
  RISK_TREATMENT_LABELS,
} from "@/domain/types";
import { formatDate } from "@/lib/utils";
import type { RiskItem } from "@/lib/types/database";

export default async function Relatorio(props: PageProps<"/app/relatorio/[id]">) {
  const { id } = await props.params;
  const { org } = await getWorkspace();
  const supabase = await createClient();

  const { data: process } = await supabase
    .from("processes")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!process) notFound();

  const [{ data: items }, { data: revisions }] = await Promise.all([
    supabase
      .from("risk_items")
      .select("*")
      .eq("process_id", id)
      .order("item_num", { ascending: true }),
    supabase
      .from("revisions")
      .select("*")
      .eq("process_id", id)
      .order("rev", { ascending: true }),
  ]);

  const lista = (items ?? []) as RiskItem[];

  return (
    <div className="mx-auto max-w-5xl bg-white p-2 text-[12px] text-black print:max-w-none print:p-0">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <h1 className="text-lg font-bold">Pré-visualização do relatório</h1>
        <PrintButton />
      </div>

      {/* Cabeçalho ISO */}
      <div className="border border-black">
        <div className="flex items-stretch border-b border-black">
          <div className="flex flex-1 flex-col justify-center p-2">
            <p className="text-sm font-bold">{org.nome}</p>
            <p className="text-[11px]">Sistema de Gestão Integrada: {org.sgi ?? "—"}</p>
            <p className="text-[11px]">Setor responsável: {org.setor ?? "—"}</p>
          </div>
          <div className="flex w-64 flex-col justify-center border-l border-black p-2">
            <p className="text-[11px]">
              <strong>Documento:</strong> {process.registro ?? "FRXXXX"}
            </p>
            <p className="text-[11px]">
              <strong>REV:</strong> {String(process.rev).padStart(2, "0")}
            </p>
            <p className="text-[11px]">
              <strong>Atualização:</strong> {formatDate(process.data_atualizacao)}
            </p>
          </div>
        </div>
        <div className="p-2 text-center">
          <p className="text-sm font-bold uppercase">
            Matriz de Gerenciamento de Riscos e Oportunidades
          </p>
          <p className="text-[11px]">Processo: {process.nome}</p>
        </div>
      </div>

      {/* Itens */}
      <div className="mt-4 flex flex-col gap-3">
        {lista.map((it) => {
          const isRisk = it.kind === "RISCO";
          const delta =
            isRisk && it.total > 0 && it.total2 > 0
              ? compareReassessment(
                  { gut: it.gut, vif: it.vif },
                  { gut: it.gut2, vif: it.vif2 }
                )
              : null;
          return (
            <div key={it.id} className="break-inside-avoid border border-black">
              <div className="flex items-center justify-between bg-gray-100 px-2 py-1">
                <span className="font-bold">
                  {it.item_num ? `Item ${it.item_num} — ` : ""}
                  {isRisk ? "RISCO" : "OPORTUNIDADE"}
                </span>
                <span className="text-[11px]">
                  {isRisk
                    ? `GxUxT + VIF = ${it.total} (${priorityLevel(it.total).label}) · ${riskSignificance(it.gut, it.vif)}`
                    : `VxIxC = ${it.vic} · ${opportunitySignificance(it.vic)}`}
                </span>
              </div>
              <table className="w-full border-collapse">
                <tbody>
                  <Tr label="Descrição" value={it.descricao} />
                  <Tr label="Efeito" value={it.efeito} />
                  <Tr label="Partes Interessadas" value={it.partes_interessadas} />
                  <Tr label="Necessidades / Expectativas" value={it.necessidades} />
                  <Tr label="Fator ou Questão" value={it.fator_questao} />
                  <Tr
                    label="Origem"
                    value={it.origem ? `${it.origem} · ${ORIGEM_LABELS[it.origem]}` : null}
                  />
                  {isRisk ? (
                    <>
                      <Tr
                        label="Avaliação do Risco"
                        value={
                          `G=${it.g ?? "-"}  U=${it.u ?? "-"}  T=${it.t ?? "-"}  →  GxUxT=${it.gut}\n` +
                          `CR=${it.cr ?? "-"}  LC=${it.lc ?? "-"}  IA=${it.ia ?? "-"}  →  VIF=${it.vif}\n` +
                          `GxUxT + VIF = ${it.total}  →  ${riskSignificance(it.gut, it.vif)}`
                        }
                      />
                      <Tr
                        label="Opção para Abordar o Risco"
                        value={
                          it.treatment_option
                            ? `${it.treatment_option} · ${RISK_TREATMENT_LABELS[it.treatment_option]}`
                            : null
                        }
                      />
                      <Tr label="Ações de Prevenção" value={it.acoes_prevencao} />
                      <Tr label="Ações de Mitigação" value={it.acoes_mitigacao} />
                      {it.total2 > 0 && (
                        <Tr
                          label="Reavaliação do Risco"
                          value={
                            `G=${it.g2 ?? "-"}  U=${it.u2 ?? "-"}  T=${it.t2 ?? "-"}  →  GxUxT=${it.gut2}\n` +
                            `CR=${it.cr2 ?? "-"}  LC=${it.lc2 ?? "-"}  IA=${it.ia2 ?? "-"}  →  VIF=${it.vif2}\n` +
                            `GxUxT + VIF = ${it.total2}  →  ${riskSignificance(it.gut2, it.vif2)}` +
                            (delta
                              ? `  (${delta.improved ? "redução" : "aumento"} de ${Math.abs(
                                  Math.round(delta.percent)
                                )}%)`
                              : "")
                          }
                        />
                      )}
                      <Tr label="Ações Adicionais" value={it.acoes_adicionais} />
                    </>
                  ) : (
                    <>
                      <Tr
                        label="Avaliação da Oportunidade"
                        value={
                          `V=${it.v ?? "-"}  I=${it.i ?? "-"}  C=${it.c ?? "-"}  →  VxIxC=${it.vic}\n` +
                          `→ ${opportunitySignificance(it.vic)}`
                        }
                      />
                      <Tr label="Ações para Captar a Oportunidade" value={it.acoes_captacao} />
                    </>
                  )}
                  <Tr
                    label="Avaliação da Eficácia"
                    value={
                      it.avaliacao_eficacia ? EFICACIA_LABELS[it.avaliacao_eficacia] : null
                    }
                  />
                  <Tr label="Justificativa / evidência" value={it.eficacia_observacao} />
                </tbody>
              </table>
            </div>
          );
        })}
      </div>

      {/* Histórico de revisões */}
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
            {(revisions ?? []).map((r) => (
              <tr key={r.id}>
                <td className="border border-black px-1 py-0.5">{String(r.rev).padStart(2, "0")}</td>
                <td className="border border-black px-1 py-0.5">{formatDate(r.data)}</td>
                <td className="border border-black px-1 py-0.5">{r.descricao ?? "—"}</td>
                <td className="border border-black px-1 py-0.5">{r.elaborador ?? "—"}</td>
                <td className="border border-black px-1 py-0.5">{r.verificador ?? "—"}</td>
                <td className="border border-black px-1 py-0.5">{r.aprovador ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
        Documento gerado pelo Sistema de Auditoria de Riscos e Oportunidades —{" "}
        {formatDate(new Date().toISOString())}
      </p>
    </div>
  );
}

function Tr({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <tr className="align-top">
      <td className="w-44 border border-black bg-gray-50 px-1 py-0.5 font-semibold">
        {label}
      </td>
      <td className="border border-black px-1 py-0.5 whitespace-pre-wrap">{value}</td>
    </tr>
  );
}
