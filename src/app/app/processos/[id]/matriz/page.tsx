import Link from "next/link";
import { notFound } from "next/navigation";
import { getWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import {
  opportunitySignificance,
  riskSignificance,
  priorityLevel,
} from "@/domain/scoring";
import { formatDate } from "@/lib/utils";
import { FREQUENCIA_LABELS, itemCode } from "@/domain/types";
import type { RiskItem } from "@/lib/types/database";
import { FileDown, Plus } from "lucide-react";

/**
 * Visão "planilha" — reproduz a Matriz de Gerenciamento de Riscos e
 * Oportunidades (FRXXXX) com os mesmos blocos e a mesma ordem de colunas do
 * modelo, para quem já está habituado ao formulário em Excel.
 */
export default async function MatrizPage(
  props: PageProps<"/app/processos/[id]/matriz">
) {
  const { id } = await props.params;
  const { org } = await getWorkspace();
  const supabase = await createClient();

  const { data: process } = await supabase
    .from("processes")
    .select("*")
    .eq("id", id)
    .eq("org_id", org.id)
    .maybeSingle();
  if (!process) notFound();

  const [{ data }, { data: area }] = await Promise.all([
    supabase
      .from("risk_items")
      .select("*")
      .eq("process_id", id)
      .order("kind", { ascending: false })
      .order("seq", { ascending: true }),
    process.area_id
      ? supabase.from("areas").select("*").eq("id", process.area_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const itens = (data ?? []) as RiskItem[];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href={`/app/processos/${id}`}
            className="text-sm text-muted-foreground hover:underline"
          >
            ← {process.nome}
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">
            Matriz de Gerenciamento de Riscos e Oportunidades
          </h1>
          <p className="text-sm text-muted-foreground">
            {org.nome} · {process.registro ?? "FRXXXX"} · REV{" "}
            {String(process.rev).padStart(2, "0")} · Área: {area?.nome ?? "—"} · Gestor
            da Área: {area?.gestor ?? "—"} · Processo: {process.nome} · Responsável pelo
            Processo: {process.responsavel ?? "—"} · Atualização:{" "}
            {formatDate(process.data_atualizacao)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/app/relatorios/pdf?processo=${id}`} target="_blank">
            <Button variant="outline" size="sm">
              <FileDown className="h-4 w-4" /> Relatório
            </Button>
          </Link>
          <Link href={`/app/itens/novo?process=${id}`}>
            <Button size="sm">
              <Plus className="h-4 w-4" /> Novo item
            </Button>
          </Link>
        </div>
      </div>

      {itens.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum item nesta matriz ainda.{" "}
          <Link href={`/app/itens/novo?process=${id}`} className="text-primary hover:underline">
            Adicionar o primeiro
          </Link>
          .
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-max min-w-full border-collapse text-[11px]">
            <thead>
              {/* Faixa dos blocos, como no cabeçalho mesclado da planilha */}
              <tr className="bg-muted text-center font-semibold">
                <Block span={5}>Contexto Organizacional</Block>
                <Block span={3}>Identificação dos Riscos e Oportunidades</Block>
                <Block span={9}>Avaliação dos Riscos</Block>
                <Block span={3}>Tratamento dos Riscos</Block>
                <Block span={2}>Monitoramento das Ações</Block>
                <Block span={9}>Reavaliação dos Riscos</Block>
                <Block span={1}>Tratamento dos Riscos Residuais</Block>
                <Block span={2}>Monitoramento das Ações</Block>
                <Block span={5}>Avaliação das Oportunidades</Block>
                <Block span={1}>Tratamento das Oportunidades</Block>
                <Block span={2}>Monitoramento das Ações</Block>
                <Block span={1}>Avaliação da Eficácia</Block>
              </tr>
              <tr className="bg-muted/60 text-left">
                {/* Contexto */}
                <Th>Identificador</Th>
                <Th>Partes Interessadas</Th>
                <Th>Necessidades / Expectativas</Th>
                <Th>Fator ou Questão</Th>
                <Th>Origem</Th>
                {/* Identificação */}
                <Th>R/O</Th>
                <Th>Descrição</Th>
                <Th>Efeito</Th>
                {/* Avaliação */}
                <Th>G</Th>
                <Th>U</Th>
                <Th>T</Th>
                <Th>GxUxT</Th>
                <Th>CR</Th>
                <Th>LC</Th>
                <Th>IA</Th>
                <Th>VIF</Th>
                <Th>Signif.</Th>
                {/* Tratamento */}
                <Th>Opção</Th>
                <Th>Ações de Prevenção</Th>
                <Th>Ações de Mitigação</Th>
                <Th>Método/Ferramenta</Th>
                <Th>Frequência</Th>
                {/* Reavaliação */}
                <Th>G</Th>
                <Th>U</Th>
                <Th>T</Th>
                <Th>GxUxT</Th>
                <Th>CR</Th>
                <Th>LC</Th>
                <Th>IA</Th>
                <Th>VIF</Th>
                <Th>Signif.</Th>
                {/* Residual */}
                <Th>Ações Adicionais</Th>
                <Th>Método/Ferramenta</Th>
                <Th>Frequência</Th>
                {/* Oportunidades */}
                <Th>V</Th>
                <Th>I</Th>
                <Th>C</Th>
                <Th>VxIxC</Th>
                <Th>Signif.</Th>
                <Th>Ações para Captar</Th>
                <Th>Método/Ferramenta</Th>
                <Th>Frequência</Th>
                {/* Eficácia */}
                <Th>Avaliação da Eficácia</Th>
              </tr>
            </thead>
            <tbody>
              {itens.map((it) => {
                const isRisk = it.kind === "RISCO";
                const sig = riskSignificance(it.gut, it.vif);
                const sig2 = riskSignificance(it.gut2, it.vif2);
                const sigO = opportunitySignificance(it.vic);
                return (
                  <tr key={it.id} className="border-t border-border align-top hover:bg-muted/40">
                    <Td>
                      <Link
                        href={`/app/itens/${it.id}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {itemCode(it.kind, it.seq)}
                      </Link>
                    </Td>
                    <Td wide>{it.partes_interessadas}</Td>
                    <Td wide>{it.necessidades}</Td>
                    <Td wide>{it.fator_questao}</Td>
                    <Td center>{it.origem}</Td>

                    <Td center>{isRisk ? "R" : "O"}</Td>
                    <Td wide>{it.descricao}</Td>
                    <Td wide>{it.efeito}</Td>

                    <Td center>{isRisk ? it.g : null}</Td>
                    <Td center>{isRisk ? it.u : null}</Td>
                    <Td center>{isRisk ? it.t : null}</Td>
                    <Td center strong>
                      {isRisk ? it.gut : null}
                    </Td>
                    <Td center>{isRisk ? it.cr : null}</Td>
                    <Td center>{isRisk ? it.lc : null}</Td>
                    <Td center>{isRisk ? it.ia : null}</Td>
                    <Td center strong>
                      {isRisk ? it.vif : null}
                    </Td>
                    <SigTd show={isRisk} value={sig} total={it.total} />

                    <Td center>{isRisk ? it.treatment_option : null}</Td>
                    <Td wide>{isRisk ? it.acoes_prevencao : null}</Td>
                    <Td wide>{isRisk ? it.acoes_mitigacao : null}</Td>
                    <Td wide>{isRisk ? it.monitoramento_metodo : null}</Td>
                    <Td>{isRisk ? freq(it.monitoramento_frequencia) : null}</Td>

                    <Td center>{isRisk ? it.g2 : null}</Td>
                    <Td center>{isRisk ? it.u2 : null}</Td>
                    <Td center>{isRisk ? it.t2 : null}</Td>
                    <Td center strong>
                      {isRisk ? it.gut2 : null}
                    </Td>
                    <Td center>{isRisk ? it.cr2 : null}</Td>
                    <Td center>{isRisk ? it.lc2 : null}</Td>
                    <Td center>{isRisk ? it.ia2 : null}</Td>
                    <Td center strong>
                      {isRisk ? it.vif2 : null}
                    </Td>
                    <SigTd show={isRisk} value={sig2} total={it.total2} />

                    <Td wide>{isRisk ? it.acoes_adicionais : null}</Td>
                    <Td wide>{isRisk ? it.monitoramento_metodo2 : null}</Td>
                    <Td>{isRisk ? freq(it.monitoramento_frequencia2) : null}</Td>

                    <Td center>{!isRisk ? it.v : null}</Td>
                    <Td center>{!isRisk ? it.i : null}</Td>
                    <Td center>{!isRisk ? it.c : null}</Td>
                    <Td center strong>
                      {!isRisk ? it.vic : null}
                    </Td>
                    <SigTd show={!isRisk} value={sigO} total={it.vic} />
                    <Td wide>{!isRisk ? it.acoes_captacao : null}</Td>
                    <Td wide>{!isRisk ? it.monitoramento_metodo : null}</Td>
                    <Td>{!isRisk ? freq(it.monitoramento_frequencia) : null}</Td>

                    <Td wide>
                      {it.avaliacao_eficacia === "EFICAZ"
                        ? "Ação Eficaz"
                        : it.avaliacao_eficacia === "NAO_EFICAZ"
                          ? "Ação Não Eficaz"
                          : null}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Risco significativo quando GxUxT + VIF ≥ 72. Oportunidade significativa quando
        VxIxC ≥ 81. Clique no identificador para abrir o item.
      </p>
    </div>
  );
}

const freq = (f: RiskItem["monitoramento_frequencia"]) => (f ? FREQUENCIA_LABELS[f] : null);

function Block({ span, children }: { span: number; children: React.ReactNode }) {
  return (
    <th colSpan={span} className="border border-border px-2 py-1">
      {children}
    </th>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="border border-border px-2 py-1 font-semibold whitespace-nowrap">
      {children}
    </th>
  );
}

function Td({
  children,
  center,
  strong,
  wide,
}: {
  children?: React.ReactNode;
  center?: boolean;
  strong?: boolean;
  wide?: boolean;
}) {
  return (
    <td
      className={[
        "border border-border px-2 py-1",
        center ? "text-center" : "",
        strong ? "font-semibold" : "",
        wide ? "min-w-[10rem] max-w-[16rem]" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children ?? <span className="text-muted-foreground">—</span>}
    </td>
  );
}

/** Célula de significância com o realce de cor da faixa, como na planilha. */
function SigTd({
  show,
  value,
  total,
}: {
  show: boolean;
  value: "SIGN" | "NSIGN";
  total: number;
}) {
  if (!show) return <Td center />;
  const isSign = value === "SIGN";
  return (
    <td
      title={`Pontuação: ${total} · ${priorityLevel(total).label}`}
      className="border border-border px-2 py-1 text-center font-semibold"
      style={{
        backgroundColor: isSign ? "#fee2e2" : "#dcfce7",
        color: isSign ? "#991b1b" : "#166534",
      }}
    >
      {value}
    </td>
  );
}
