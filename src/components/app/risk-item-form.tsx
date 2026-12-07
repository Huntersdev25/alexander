"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { SignificanceBadge, ScorePill } from "@/components/app/score-badges";
import { CatalogSelect } from "@/components/app/catalog-select";
import {
  pesoCustoDoRisco,
  pesoInvestimentoNaAcao,
  pesoLucroCessante,
  type CriteriaSet,
  type CriterioKey,
  type CriterionRow,
} from "@/domain/criteria";
import {
  calcGut,
  calcVic,
  calcVif,
  compareReassessment,
  opportunitySignificance,
  riskSignificance,
  RISK_SIGN_THRESHOLD,
  OPPORTUNITY_SIGN_THRESHOLD,
} from "@/domain/scoring";
import type {
  Area,
  CatalogoItem,
  Efeito,
  Fator,
  ItemKind,
  ItemStage,
  Necessidade,
  ParteInteressada,
  Process,
  Requisito,
  RiskItem,
} from "@/lib/types/database";
import {
  EFICACIA_LABELS,
  FREQUENCIA_LABELS,
  ORIGEM_LABELS,
  REQUISITO_TIPO_LABELS,
  RISK_TREATMENT_DESCRIPTIONS,
  RISK_TREATMENT_LABELS,
  itemCode,
  type RiskTreatmentOption,
} from "@/domain/types";
import { cn } from "@/lib/utils";
import { Check, AlertTriangle, Save, Lock } from "lucide-react";

type Weight = number | "";
type SecaoId =
  | "contexto"
  | "identificacao"
  | "avaliacao"
  | "tratamento"
  | "reavaliacao"
  | "eficacia";

/** Cadastros que alimentam as listas suspensas do formulário. */
export interface ItemFormCadastros {
  areas: Area[];
  processos: Process[];
  partes: ParteInteressada[];
  necessidades: Necessidade[];
  requisitos: Requisito[];
  fatores: Fator[];
  catalogo: CatalogoItem[];
  efeitos: Efeito[];
}

// ---------------------------------------------------------------------------
// Campos auxiliares
// ---------------------------------------------------------------------------

/**
 * Seleção do peso. Os parâmetros (textos das faixas) são fixos para o usuário:
 * vêm do padrão do procedimento ou do ajuste feito pelo administrador para
 * este cliente.
 */
function CriterionSelect({
  name,
  label,
  rows,
  value,
  onChange,
}: {
  name: string;
  label: string;
  rows: CriterionRow<number>[];
  value: Weight;
  onChange: (v: Weight) => void;
}) {
  const selected = rows.find((r) => r.peso === value);
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Select
        id={name}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
      >
        <option value="">Selecione…</option>
        {rows.map((r) => (
          <option key={r.peso} value={r.peso} title={r.descricao}>
            {r.peso} · {r.parametro}
          </option>
        ))}
      </Select>
      {selected && (
        <p className="text-xs leading-snug text-muted-foreground">{selected.descricao}</p>
      )}
    </div>
  );
}

/** Campo opcional de memória de cálculo que preenche o peso correspondente. */
function MemoriaCalculo({
  name,
  label,
  defaultValue,
  derive,
  onDerive,
}: {
  name: string;
  label: string;
  defaultValue?: number | null;
  derive: (v: number) => number;
  onDerive: (peso: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name} className="text-xs font-normal text-muted-foreground">
        {label}
      </Label>
      <Input
        id={name}
        name={name}
        type="number"
        step="0.01"
        min="0"
        defaultValue={defaultValue ?? ""}
        onChange={(e) => {
          const v = e.target.value;
          if (v.trim() === "") return;
          const n = Number(v);
          if (Number.isFinite(n)) onDerive(derive(n));
        }}
      />
    </div>
  );
}

/** Aviso de parâmetros bloqueados (Notas 1 e 2 das Abas 3 e 5). */
function ParametrosBloqueados({ personalizado }: { personalizado: boolean }) {
  return (
    <p className="flex items-start gap-2 rounded-md border border-border bg-muted/60 p-3 text-xs text-muted-foreground">
      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span>
        Parâmetros de avaliação padronizados, bloqueados para edição. Somente o
        Administrador do Sistema pode alterá-los, a pedido do cliente.
        {personalizado && (
          <strong className="text-foreground"> Este cliente usa parâmetros personalizados.</strong>
        )}
      </span>
    </p>
  );
}

/** Bloco GUT + VIF, usado na avaliação e na reavaliação. */
function AvaliacaoRisco({
  suffix,
  g,
  u,
  t,
  cr,
  lc,
  ia,
  set,
  item,
  criteria,
  customized,
}: {
  suffix: "" | "2";
  g: Weight;
  u: Weight;
  t: Weight;
  cr: Weight;
  lc: Weight;
  ia: Weight;
  set: Record<"g" | "u" | "t" | "cr" | "lc" | "ia", (v: Weight) => void>;
  item?: RiskItem;
  criteria: CriteriaSet;
  customized: Set<CriterioKey>;
}) {
  const gut = g !== "" && u !== "" && t !== "" ? calcGut({ g, u, t }) : null;
  const vif = cr !== "" && lc !== "" && ia !== "" ? calcVif({ cr, lc, ia }) : null;
  const total = (gut ?? 0) + (vif ?? 0);
  const k = (base: string) => `${base}${suffix}`;
  const inicial = suffix === "";
  // A memória de cálculo converte valores pelas faixas PADRÃO; se o cliente tem
  // faixas próprias, a conversão automática deixaria de valer.
  const memoria = !["CUSTO_DO_RISCO", "LUCRO_CESSANTE", "INVESTIMENTO_NA_ACAO"].some((c) =>
    customized.has(c as CriterioKey)
  );

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <div>
          <h3 className="text-sm font-semibold">Matriz GUT</h3>
          <p className="text-xs text-muted-foreground">
            Quão grave é, com que urgência exige ação e como evolui se nada for feito.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <CriterionSelect name={k("g")} label="Gravidade (G)" rows={criteria.GRAVIDADE} value={g} onChange={set.g} />
          <CriterionSelect name={k("u")} label="Urgência (U)" rows={criteria.URGENCIA} value={u} onChange={set.u} />
          <CriterionSelect name={k("t")} label="Tendência (T)" rows={criteria.TENDENCIA} value={t} onChange={set.t} />
        </div>
        <ScorePill label="GxUxT =" value={gut ?? "—"} title="Máximo 125" />
      </section>

      <section className="flex flex-col gap-3 border-t border-border pt-6">
        <div>
          <h3 className="text-sm font-semibold">Impacto Financeiro (VIF)</h3>
          <p className="text-xs text-muted-foreground">
            Custo do Risco, Lucro Cessante e Investimento na Ação, pelas faixas de valores
            padronizadas.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <CriterionSelect name={k("cr")} label="Custo do Risco (CR)" rows={criteria.CUSTO_DO_RISCO} value={cr} onChange={set.cr} />
          <CriterionSelect name={k("lc")} label="Lucro Cessante (LC)" rows={criteria.LUCRO_CESSANTE} value={lc} onChange={set.lc} />
          <CriterionSelect name={k("ia")} label="Investimento na Ação (IA)" rows={criteria.INVESTIMENTO_NA_ACAO} value={ia} onChange={set.ia} />
        </div>

        {memoria && (
          <details className="rounded-md border border-dashed border-border p-3">
            <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
              Não sabe o peso? Informe os valores e o sistema escolhe
            </summary>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <MemoriaCalculo
                name={k("custo_do_risco") + "_valor"}
                label="Custo estimado (R$)"
                defaultValue={inicial ? item?.custo_do_risco_valor : item?.custo_do_risco2_valor}
                derive={pesoCustoDoRisco}
                onDerive={set.cr}
              />
              <MemoriaCalculo
                name={k("lucro_cessante") + "_valor"}
                label="Lucro cessante (% do previsto)"
                defaultValue={inicial ? item?.lucro_cessante_valor : item?.lucro_cessante2_valor}
                derive={pesoLucroCessante}
                onDerive={set.lc}
              />
              <MemoriaCalculo
                name={k("investimento_em_acao") + "_valor"}
                label="Investimento previsto (R$)"
                defaultValue={
                  inicial ? item?.investimento_em_acao_valor : item?.investimento_em_acao2_valor
                }
                derive={pesoInvestimentoNaAcao}
                onDerive={set.ia}
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Só o peso entra no cálculo; o valor fica guardado como memória de cálculo.
            </p>
          </details>
        )}

        <ScorePill label="VIF (CRxLCxIA) =" value={vif ?? "—"} title="Máximo 125" />
      </section>

      <ResultadoRisco gut={gut} vif={vif} total={total} />
    </div>
  );
}

/** Faixa de resultado da avaliação de um risco. */
function ResultadoRisco({
  gut,
  vif,
  total,
}: {
  gut: number | null;
  vif: number | null;
  total: number;
}) {
  const completo = gut !== null && vif !== null;
  const sig = riskSignificance(gut, vif);
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-md border p-4",
        !completo
          ? "border-dashed border-border bg-muted/40"
          : sig === "SIGN"
            ? "border-destructive/40 bg-destructive/5"
            : "border-[#166534]/30 bg-[#dcfce7]/40"
      )}
    >
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-mono">
          {gut ?? "—"} <span className="text-muted-foreground">(GxUxT)</span> +{" "}
          {vif ?? "—"} <span className="text-muted-foreground">(VIF)</span> ={" "}
          <strong>{completo ? total : "—"}</strong>
        </span>
        {completo && <SignificanceBadge value={sig} full />}
      </div>
      <p className="text-xs text-muted-foreground">
        {completo
          ? sig === "SIGN"
            ? `${total} ≥ ${RISK_SIGN_THRESHOLD} — risco significativo, exige tratamento.`
            : `${total} < ${RISK_SIGN_THRESHOLD} — risco não significativo.`
          : `Preencha os seis pesos. O risco é significativo quando a soma atinge ${RISK_SIGN_THRESHOLD}.`}
      </p>
    </div>
  );
}

/** Método/ferramenta e frequência de monitoramento (Abas 4 e 5). */
function Monitoramento({
  suffix,
  metodo,
  frequencia,
  oportunidade,
}: {
  suffix: "" | "2";
  metodo?: string | null;
  frequencia?: string | null;
  oportunidade?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-3">
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <Label htmlFor={`monitoramento_metodo${suffix}`}>Métodos/Ferramentas de Monitoramento</Label>
        <Textarea
          id={`monitoramento_metodo${suffix}`}
          name={`monitoramento_metodo${suffix}`}
          defaultValue={metodo ?? ""}
          placeholder={
            oportunidade
              ? "Como será monitorada a eficácia das ações para captar a oportunidade"
              : "Mecanismos de monitoramento da eficácia das ações para prevenir e/ou mitigar o risco"
          }
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`monitoramento_frequencia${suffix}`}>Frequência de Monitoramento</Label>
        <Select
          id={`monitoramento_frequencia${suffix}`}
          name={`monitoramento_frequencia${suffix}`}
          defaultValue={frequencia ?? ""}
        >
          <option value="">Selecione…</option>
          {Object.entries(FREQUENCIA_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}

/** Campo somente leitura, preenchido automaticamente a partir do cadastro. */
function Auto({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} readOnly tabIndex={-1} className="bg-muted text-muted-foreground" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Seções e trilha
// ---------------------------------------------------------------------------

interface SecaoMeta {
  id: SecaoId;
  titulo: string;
  proc: string;
  ajuda: string;
}

/** Cartão de uma seção da matriz, com âncora para a trilha. */
function Secao({
  id,
  numero,
  meta,
  done,
  oculta,
  children,
}: {
  id: SecaoId;
  numero: number;
  meta: SecaoMeta;
  done: boolean;
  oculta?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card id={id} className={cn("scroll-mt-32", oculta && "hidden")}>
      <div className="flex items-start gap-3 border-b border-border px-6 py-4">
        <span
          className={cn(
            "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
            done ? "bg-[#166534] text-white" : "bg-muted text-muted-foreground"
          )}
        >
          {done ? <Check className="h-3.5 w-3.5" /> : numero}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">
            Aba {numero} · Procedimento {meta.proc}
          </p>
          <h2 className="text-base font-semibold">{meta.titulo}</h2>
          <p className="text-sm text-muted-foreground">{meta.ajuda}</p>
        </div>
      </div>
      <CardContent className="px-6 py-6">{children}</CardContent>
    </Card>
  );
}

/** Trilha fixa: mostra o progresso e leva até a seção. */
function Trilha({
  secoes,
  ativa,
  isDone,
}: {
  secoes: SecaoMeta[];
  ativa: SecaoId | null;
  isDone: (id: SecaoId) => boolean;
}) {
  return (
    <ol className="flex flex-wrap gap-1.5">
      {secoes.map((s, idx) => {
        const atual = s.id === ativa;
        const ok = isDone(s.id);
        return (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              onClick={(e) => {
                e.preventDefault();
                document
                  .getElementById(s.id)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className={cn(
                "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors",
                atual
                  ? "border-primary bg-primary text-primary-foreground"
                  : ok
                    ? "border-[#166534]/40 bg-[#dcfce7] text-[#166534] hover:border-[#166534]"
                    : "border-border bg-card text-muted-foreground hover:border-primary"
              )}
            >
              <span
                className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                  atual
                    ? "bg-primary-foreground text-primary"
                    : ok
                      ? "bg-[#166534] text-white"
                      : "bg-muted text-muted-foreground"
                )}
              >
                {ok && !atual ? <Check className="h-2.5 w-2.5" /> : idx + 1}
              </span>
              <span className="font-medium">{s.titulo}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}

// ---------------------------------------------------------------------------
// Formulário
// ---------------------------------------------------------------------------

export function RiskItemForm({
  action,
  item,
  defaultProcessId,
  cadastros,
  criteria,
  customized,
  nextSeq,
  usuario,
}: {
  action: (formData: FormData) => void;
  item?: RiskItem;
  defaultProcessId?: string;
  cadastros: ItemFormCadastros;
  criteria: CriteriaSet;
  customized: CriterioKey[];
  /** Próximo número de cada tipo — exibido, mas só efetivado ao salvar. */
  nextSeq: Record<ItemKind, number>;
  /** Usuário atual — vira o "Responsável pela Revisão/Atualização". */
  usuario: string;
}) {
  const custom = new Set(customized);
  const [cad, setCad] = useState(cadastros);
  const addTo =
    <K extends keyof ItemFormCadastros>(key: K) =>
    (row: Record<string, unknown>) =>
      setCad((p) => ({ ...p, [key]: [...p[key], row as unknown as ItemFormCadastros[K][number]] }));

  const [kind, setKind] = useState<ItemKind>(item?.kind ?? "RISCO");
  const [ativa, setAtiva] = useState<SecaoId | null>("contexto");
  const [encerrado, setEncerrado] = useState(item?.stage === "ENCERRADO");

  // Cabeçalho — Área / Processo
  const procInicial = cad.processos.find((p) => p.id === (item?.process_id ?? defaultProcessId));
  const [areaId, setAreaId] = useState(item?.area_id ?? procInicial?.area_id ?? "");
  const [procId, setProcId] = useState(procInicial?.id ?? "");
  const area = cad.areas.find((a) => a.id === areaId);
  const proc = cad.processos.find((p) => p.id === procId);
  const procsDaArea = cad.processos.filter((p) => p.area_id === areaId);

  // Aba 1 — cadeia Parte Interessada → Necessidade → Fator
  const [parteId, setParteId] = useState(item?.parte_id ?? "");
  const [necId, setNecId] = useState(item?.necessidade_id ?? "");
  const [fatorId, setFatorId] = useState(item?.fator_id ?? "");
  const necsDaParte = cad.necessidades.filter((n) => n.parte_id === parteId);
  const fatoresDaNec = cad.fatores.filter((f) => f.necessidade_id === necId);
  const nec = cad.necessidades.find((n) => n.id === necId);
  const fator = cad.fatores.find((f) => f.id === fatorId);
  const requisitos = cad.requisitos.filter((r) => r.necessidade_id === necId);

  // Aba 2 — Risco/Oportunidade e Efeito
  const [catId, setCatId] = useState(item?.catalogo_id ?? "");
  const [efeitoId, setEfeitoId] = useState(item?.efeito_id ?? "");
  const cat = cad.catalogo.find((c) => c.id === catId);

  // Campos de texto acompanhados para calcular o progresso da trilha.
  const [txt, setTxt] = useState({
    treatment_option: (item?.treatment_option ?? "") as string,
    acoes_prevencao: item?.acoes_prevencao ?? "",
    acoes_mitigacao: item?.acoes_mitigacao ?? "",
    acoes_captacao: item?.acoes_captacao ?? "",
    acoes_adicionais: item?.acoes_adicionais ?? "",
    avaliacao_eficacia: (item?.avaliacao_eficacia ?? "") as string,
  });
  const upd =
    (k: keyof typeof txt) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setTxt((p) => ({ ...p, [k]: e.target.value }));

  // Pesos
  const [g, setG] = useState<Weight>(item?.g ?? "");
  const [u, setU] = useState<Weight>(item?.u ?? "");
  const [t, setT] = useState<Weight>(item?.t ?? "");
  const [cr, setCr] = useState<Weight>(item?.cr ?? "");
  const [lc, setLc] = useState<Weight>(item?.lc ?? "");
  const [ia, setIa] = useState<Weight>(item?.ia ?? "");
  const [g2, setG2] = useState<Weight>(item?.g2 ?? "");
  const [u2, setU2] = useState<Weight>(item?.u2 ?? "");
  const [t2, setT2] = useState<Weight>(item?.t2 ?? "");
  const [cr2, setCr2] = useState<Weight>(item?.cr2 ?? "");
  const [lc2, setLc2] = useState<Weight>(item?.lc2 ?? "");
  const [ia2, setIa2] = useState<Weight>(item?.ia2 ?? "");
  const [v, setV] = useState<Weight>(item?.v ?? "");
  const [i, setI] = useState<Weight>(item?.i ?? "");
  const [c, setC] = useState<Weight>(item?.c ?? "");

  const isRisk = kind === "RISCO";

  const gut = g !== "" && u !== "" && t !== "" ? calcGut({ g, u, t }) : 0;
  const vif = cr !== "" && lc !== "" && ia !== "" ? calcVif({ cr, lc, ia }) : 0;
  const gut2 = g2 !== "" && u2 !== "" && t2 !== "" ? calcGut({ g: g2, u: u2, t: t2 }) : 0;
  const vif2 = cr2 !== "" && lc2 !== "" && ia2 !== "" ? calcVif({ cr: cr2, lc: lc2, ia: ia2 }) : 0;
  const vic = v !== "" && i !== "" && c !== "" ? calcVic({ v, i, c }) : 0;

  const delta =
    isRisk && gut + vif > 0 && gut2 + vif2 > 0
      ? compareReassessment({ gut, vif }, { gut: gut2, vif: vif2 })
      : null;

  const SECOES: SecaoMeta[] = isRisk
    ? [
        { id: "contexto", titulo: "Contexto", proc: "3.1", ajuda: "Quem é afetado e qual fator origina o risco." },
        { id: "identificacao", titulo: "Identificação", proc: "3.2", ajuda: "É risco ou oportunidade? Identifique-o e seu efeito." },
        { id: "avaliacao", titulo: "Avaliação", proc: "3.3", ajuda: "Pontue pela matriz GUT e pelo impacto financeiro." },
        { id: "tratamento", titulo: "Tratamento", proc: "3.4", ajuda: "Como o risco será abordado, com quais ações e como serão monitoradas." },
        { id: "reavaliacao", titulo: "Reavaliação", proc: "3.5 e 3.6", ajuda: "Depois de implantar as ações, pontue de novo." },
        { id: "eficacia", titulo: "Eficácia", proc: "3.9", ajuda: "As ações funcionaram?" },
      ]
    : [
        { id: "contexto", titulo: "Contexto", proc: "3.1", ajuda: "Quem é afetado e qual fator origina a oportunidade." },
        { id: "identificacao", titulo: "Identificação", proc: "3.2", ajuda: "É risco ou oportunidade? Identifique-a e seu efeito." },
        { id: "avaliacao", titulo: "Avaliação", proc: "3.7", ajuda: "Pontue por viabilidade, impacto e custo." },
        { id: "tratamento", titulo: "Tratamento", proc: "3.8", ajuda: "Quais ações captam a oportunidade e como serão monitoradas." },
        { id: "eficacia", titulo: "Eficácia", proc: "3.9", ajuda: "A oportunidade foi captada?" },
      ];

  function isDone(id: SecaoId): boolean {
    switch (id) {
      case "contexto":
        return fatorId !== "";
      case "identificacao":
        return catId !== "";
      case "avaliacao":
        return isRisk ? gut > 0 && vif > 0 : vic > 0;
      case "tratamento":
        return isRisk
          ? txt.treatment_option !== "" &&
              (txt.acoes_prevencao.trim() !== "" || txt.acoes_mitigacao.trim() !== "")
          : txt.acoes_captacao.trim() !== "";
      case "reavaliacao":
        return gut2 > 0 && vif2 > 0;
      case "eficacia":
        return txt.avaliacao_eficacia !== "";
    }
  }

  const num = (id: SecaoId) => SECOES.findIndex((s) => s.id === id) + 1;
  const concluidas = SECOES.filter((s) => isDone(s.id)).length;

  // Destaca na trilha a seção que está no alto da área visível.
  const chaveSecoes = SECOES.map((s) => s.id).join(",");
  useEffect(() => {
    const alvos = SECOES.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (alvos.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visiveis = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visiveis.length > 0) setAtiva(visiveis[0].target.id as SecaoId);
      },
      // Faixa estreita no topo: a seção "ativa" é a que acabou de chegar lá.
      { rootMargin: "-96px 0px -65% 0px", threshold: 0 }
    );

    alvos.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveSecoes]);

  // Estágio derivado do preenchimento — evita um seletor manual confuso.
  const stage: ItemStage = encerrado
    ? "ENCERRADO"
    : txt.avaliacao_eficacia !== ""
      ? "EFICACIA"
      : isRisk && gut2 + vif2 > 0
        ? "REAVALIACAO"
        : isDone("tratamento")
          ? "TRATAMENTO"
          : (isRisk ? gut + vif : vic) > 0
            ? "AVALIACAO"
            : "IDENTIFICACAO";

  const faltando = [
    !procId && "o Processo (cabeçalho)",
    !catId && `o ${isRisk ? "Risco" : "a Oportunidade"} (Aba 2 – Identificação)`,
  ].filter(Boolean) as string[];
  const sigAtual = isRisk
    ? riskSignificance(gut2 + vif2 > 0 ? gut2 : gut, gut2 + vif2 > 0 ? vif2 : vif)
    : opportunitySignificance(vic);
  const pontuacaoAtual = isRisk ? (gut2 + vif2 > 0 ? gut2 + vif2 : gut + vif) : vic;
  const codigo = itemCode(kind, item?.seq ?? nextSeq[kind]);
  const hoje = new Date().toLocaleDateString("pt-BR");

  /** Texto legado sem vínculo com o cadastro (itens anteriores ao módulo). */
  const legado = (temVinculo: boolean, texto: string | null | undefined) =>
    item && !temVinculo && texto ? (
      <p className="text-xs text-muted-foreground">
        Valor anterior, sem cadastro: <em>{texto}</em>
      </p>
    ) : null;

  return (
    <form action={action} className="flex flex-col gap-4">
      {item && <input type="hidden" name="id" value={item.id} />}
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="stage" value={stage} />

      {/* Cabeçalho da matriz — Área, Gestor, Processo e Responsável */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          <CatalogSelect
            id="area_id"
            name="area_id"
            label="Área"
            required
            value={areaId}
            onChange={(id) => {
              setAreaId(id);
              setProcId("");
            }}
            options={cad.areas.map((a) => ({ id: a.id, label: a.nome }))}
            slug="areas"
            onCreated={addTo("areas")}
          />
          <Auto
            id="gestor_area"
            label="Gestor de Área"
            value={area ? `${area.gestor ?? "—"}${area.cargo ? ` · ${area.cargo}` : ""}` : ""}
          />
          <CatalogSelect
            id="process_id"
            name="process_id"
            label="Processo"
            required
            value={procId}
            onChange={setProcId}
            options={procsDaArea.map((p) => ({ id: p.id, label: p.nome }))}
            slug="processos"
            parent={{ area_id: areaId }}
            disabledHint={areaId ? undefined : "Escolha a área primeiro"}
            onCreated={addTo("processos")}
          />
          <Auto
            id="responsavel_processo"
            label="Responsável pelo Processo"
            value={proc ? `${proc.responsavel ?? "—"}${proc.cargo ? ` · ${proc.cargo}` : ""}` : ""}
          />
        </CardContent>
      </Card>

      {/* Trilha fixa */}
      <div className="sticky top-0 z-20 flex flex-col gap-3 rounded-lg border border-border bg-card/95 p-4 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {concluidas} de {SECOES.length} seções preenchidas
          </span>
          <div className="flex items-center gap-2">
            {pontuacaoAtual > 0 && (
              <>
                <ScorePill
                  label={isRisk ? "GxUxT + VIF" : "VxIxC"}
                  value={pontuacaoAtual}
                />
                <SignificanceBadge value={sigAtual} />
              </>
            )}
            <Badge className="bg-muted font-mono text-muted-foreground">{codigo}</Badge>
          </div>
        </div>
        <Trilha secoes={SECOES} ativa={ativa} isDone={isDone} />
      </div>

      {/* Aba 1 — Contexto */}
      <Secao
        id="contexto"
        numero={num("contexto")}
        meta={SECOES[0]}
        done={isDone("contexto")}
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <CatalogSelect
                id="parte_id"
                name="parte_id"
                label="Partes Interessadas"
                value={parteId}
                onChange={(id) => {
                  setParteId(id);
                  setNecId("");
                  setFatorId("");
                }}
                options={cad.partes.map((p) => ({ id: p.id, label: p.nome }))}
                slug="partes-interessadas"
                onCreated={addTo("partes")}
              />
              {legado(Boolean(item?.parte_id), item?.partes_interessadas)}
            </div>
            <div className="flex flex-col gap-1">
              <CatalogSelect
                id="necessidade_id"
                name="necessidade_id"
                label="Necessidades/Expectativas"
                value={necId}
                onChange={(id) => {
                  setNecId(id);
                  setFatorId("");
                }}
                options={necsDaParte.map((n) => ({ id: n.id, label: n.descricao }))}
                slug="necessidades"
                parent={{ parte_id: parteId }}
                disabledHint={parteId ? undefined : "Escolha a parte interessada primeiro"}
                onCreated={addTo("necessidades")}
              />
              {legado(Boolean(item?.necessidade_id), item?.necessidades)}
            </div>
          </div>

          {nec?.requisitos_vinculados && (
            <div className="rounded-md border border-border bg-muted/40 p-3 text-xs">
              <p className="mb-1 font-semibold">Requisitos vinculados</p>
              {requisitos.length === 0 ? (
                <p className="text-muted-foreground">Nenhum requisito cadastrado ainda.</p>
              ) : (
                <ul className="flex flex-col gap-0.5 text-muted-foreground">
                  {requisitos.map((r) => (
                    <li key={r.id}>
                      <strong>{REQUISITO_TIPO_LABELS[r.tipo]}:</strong> {r.descricao}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="flex flex-col gap-1 sm:col-span-3">
              <CatalogSelect
                id="fator_id"
                name="fator_id"
                label="Fator ou Questão"
                value={fatorId}
                onChange={setFatorId}
                options={fatoresDaNec.map((f) => ({ id: f.id, label: f.descricao }))}
                slug="fatores"
                parent={{ necessidade_id: necId }}
                disabledHint={necId ? undefined : "Escolha a necessidade/expectativa primeiro"}
                onCreated={addTo("fatores")}
              />
              <p className="text-xs text-muted-foreground">
                É o que <em>provoca</em> o risco ou a oportunidade — não o risco em si.
              </p>
              {legado(Boolean(item?.fator_id), item?.fator_questao)}
            </div>
            <Auto
              id="origem"
              label="Origem"
              value={
                fator
                  ? `${fator.origem} · ${ORIGEM_LABELS[fator.origem]}`
                  : item?.origem && !item.fator_id
                    ? `${item.origem} · ${ORIGEM_LABELS[item.origem]}`
                    : ""
              }
            />
          </div>
        </div>
      </Secao>

      {/* Aba 2 — Identificação */}
      <Secao
        id="identificacao"
        numero={num("identificacao")}
        meta={SECOES[1]}
        done={isDone("identificacao")}
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label>Este fator leva a um risco ou a uma oportunidade?</Label>
            {item ? (
              <p className="text-sm text-muted-foreground">
                {isRisk ? "R · Risco" : "O · Oportunidade"} — o tipo não muda depois de numerado.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(["RISCO", "OPORTUNIDADE"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={kind === k}
                    onClick={() => {
                      setKind(k);
                      setCatId("");
                      setEfeitoId("");
                    }}
                    className={cn(
                      "flex flex-col gap-1 rounded-md border p-4 text-left transition-colors",
                      kind === k ? "border-primary bg-primary/5" : "border-border hover:border-primary"
                    )}
                  >
                    <span className="text-sm font-semibold">
                      {k === "RISCO" ? "R · Risco" : "O · Oportunidade"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {k === "RISCO"
                        ? "Evento que pode comprometer a entrega, o SGI, a segurança ou o meio ambiente."
                        : "Evento incerto de impacto positivo. Não confundir com as ações adotadas para tratar riscos."}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="codigo">
                Identificador {isRisk ? "do Risco" : "da Oportunidade"}
              </Label>
              <Input
                id="codigo"
                value={codigo}
                readOnly
                tabIndex={-1}
                className="bg-muted font-mono font-semibold"
              />
              <p className="text-xs text-muted-foreground">
                {item ? "Número de controle." : "Automático — efetivado ao salvar."}
              </p>
            </div>
            <div className="flex flex-col gap-1 sm:col-span-3">
              <CatalogSelect
                key={`cat-${kind}`}
                id="catalogo_id"
                name="catalogo_id"
                label={isRisk ? "Risco" : "Oportunidade"}
                required
                value={catId}
                onChange={setCatId}
                options={cad.catalogo
                  .filter((x) => x.kind === kind)
                  .map((x) => ({ id: x.id, label: x.nome }))}
                slug={isRisk ? "riscos" : "oportunidades"}
                onCreated={addTo("catalogo")}
              />
              {cat?.descricao && (
                <p className="rounded-md bg-muted p-2 text-xs text-muted-foreground">{cat.descricao}</p>
              )}
              {legado(Boolean(item?.catalogo_id), item?.descricao)}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <CatalogSelect
              key={`efeito-${kind}`}
              id="efeito_id"
              name="efeito_id"
              label="Efeito"
              value={efeitoId}
              onChange={setEfeitoId}
              options={cad.efeitos
                .filter((x) => x.kind === kind)
                .map((x) => ({ id: x.id, label: x.descricao }))}
              slug={isRisk ? "efeitos-risco" : "efeitos-oportunidade"}
              onCreated={addTo("efeitos")}
            />
            {legado(Boolean(item?.efeito_id), item?.efeito)}
          </div>
        </div>
      </Secao>

      {/* Aba 3 — Avaliação */}
      <Secao
        id="avaliacao"
        numero={num("avaliacao")}
        meta={SECOES[2]}
        done={isDone("avaliacao")}
      >
        <div className="flex flex-col gap-5">
          <ParametrosBloqueados
            personalizado={
              isRisk
                ? ["GRAVIDADE", "URGENCIA", "TENDENCIA", "CUSTO_DO_RISCO", "LUCRO_CESSANTE", "INVESTIMENTO_NA_ACAO"].some((k) => custom.has(k as CriterioKey))
                : ["VIABILIDADE", "IMPACTO", "CUSTO"].some((k) => custom.has(k as CriterioKey))
            }
          />
          <div className={cn(!isRisk && "hidden")}>
            <AvaliacaoRisco
              suffix=""
              g={g} u={u} t={t} cr={cr} lc={lc} ia={ia}
              set={{ g: setG, u: setU, t: setT, cr: setCr, lc: setLc, ia: setIa }}
              item={item}
              criteria={criteria}
              customized={custom}
            />
          </div>

          <div className={cn("flex flex-col gap-4", isRisk && "hidden")}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <CriterionSelect name="v" label="Viabilidade (V)" rows={criteria.VIABILIDADE} value={v} onChange={setV} />
              <CriterionSelect name="i" label="Impacto (I)" rows={criteria.IMPACTO} value={i} onChange={setI} />
              <CriterionSelect name="c" label="Custo (C)" rows={criteria.CUSTO} value={c} onChange={setC} />
            </div>
            <div
              className={cn(
                "flex flex-col gap-2 rounded-md border p-4",
                vic === 0
                  ? "border-dashed border-border bg-muted/40"
                  : opportunitySignificance(vic) === "SIGN"
                    ? "border-[#166534]/30 bg-[#dcfce7]/40"
                    : "border-border bg-muted/40"
              )}
            >
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-mono">
                  V × I × C = <strong>{vic > 0 ? vic : "—"}</strong>
                </span>
                {vic > 0 && <SignificanceBadge value={opportunitySignificance(vic)} full />}
              </div>
              <p className="text-xs text-muted-foreground">
                {vic > 0
                  ? opportunitySignificance(vic) === "SIGN"
                    ? `${vic} ≥ ${OPPORTUNITY_SIGN_THRESHOLD} — oportunidade significativa, vale persegui-la.`
                    : `${vic} < ${OPPORTUNITY_SIGN_THRESHOLD} — oportunidade não significativa.`
                  : `Preencha os três pesos. É significativa quando o produto atinge ${OPPORTUNITY_SIGN_THRESHOLD}.`}
              </p>
            </div>
          </div>
        </div>
      </Secao>

      {/* Aba 4 — Tratamento */}
      <Secao
        id="tratamento"
        numero={num("tratamento")}
        meta={SECOES[3]}
        done={isDone("tratamento")}
      >
        <div className="flex flex-col gap-4">
          <div className={cn("flex flex-col gap-4", !isRisk && "hidden")}>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="treatment_option">Opção para Abordar o Risco</Label>
              <Select
                id="treatment_option"
                name="treatment_option"
                value={txt.treatment_option}
                onChange={upd("treatment_option")}
              >
                <option value="">Selecione…</option>
                {Object.entries(RISK_TREATMENT_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {k} · {label}
                  </option>
                ))}
              </Select>
              {txt.treatment_option && (
                <p className="rounded-md bg-muted p-3 text-xs leading-snug text-muted-foreground">
                  {RISK_TREATMENT_DESCRIPTIONS[txt.treatment_option as RiskTreatmentOption]}
                </p>
              )}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="acoes_prevencao">Ações de Prevenção</Label>
                <Textarea
                  id="acoes_prevencao"
                  name="acoes_prevencao"
                  value={txt.acoes_prevencao}
                  onChange={upd("acoes_prevencao")}
                  placeholder="O que é feito para evitar que o risco ocorra"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="acoes_mitigacao">Ações de Mitigação</Label>
                <Textarea
                  id="acoes_mitigacao"
                  name="acoes_mitigacao"
                  value={txt.acoes_mitigacao}
                  onChange={upd("acoes_mitigacao")}
                  placeholder="O que é feito caso o risco se concretize"
                />
              </div>
            </div>
          </div>

          <div className={cn("flex flex-col gap-1.5", isRisk && "hidden")}>
            <Label htmlFor="acoes_captacao">Ações para Captar a Oportunidade</Label>
            <Textarea
              id="acoes_captacao"
              name="acoes_captacao"
              value={txt.acoes_captacao}
              onChange={upd("acoes_captacao")}
              placeholder="Ex.: Aumentar ações de marketing"
            />
          </div>

          <Monitoramento
            suffix=""
            metodo={item?.monitoramento_metodo}
            frequencia={item?.monitoramento_frequencia}
            oportunidade={!isRisk}
          />
        </div>
      </Secao>

      {/* Aba 5 — Reavaliação (só risco) */}
      <Secao
        id="reavaliacao"
        numero={isRisk ? num("reavaliacao") : 5}
        meta={
          SECOES.find((s) => s.id === "reavaliacao") ?? {
            id: "reavaliacao",
            titulo: "Reavaliação",
            proc: "3.5 e 3.6",
            ajuda: "Depois de implantar as ações, pontue de novo.",
          }
        }
        done={isDone("reavaliacao")}
        oculta={!isRisk}
      >
        <div className="flex flex-col gap-5">
          <p className="rounded-md border border-dashed border-border bg-muted/40 p-3 text-xs text-muted-foreground">
            Preencha esta seção <strong>depois</strong> de implantar as ações de prevenção
            e definir as de mitigação. Se ainda não implantou, deixe em branco e volte
            aqui mais tarde.
          </p>
          <ParametrosBloqueados
            personalizado={["GRAVIDADE", "URGENCIA", "TENDENCIA", "CUSTO_DO_RISCO", "LUCRO_CESSANTE", "INVESTIMENTO_NA_ACAO"].some((k) => custom.has(k as CriterioKey))}
          />

          <AvaliacaoRisco
            suffix="2"
            g={g2} u={u2} t={t2} cr={cr2} lc={lc2} ia={ia2}
            set={{ g: setG2, u: setU2, t: setT2, cr: setCr2, lc: setLc2, ia: setIa2 }}
            item={item}
            criteria={criteria}
            customized={custom}
          />

          {delta && (
            <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-muted p-3 text-sm">
              <ScorePill label="Antes" value={delta.before} />
              <span aria-hidden>→</span>
              <ScorePill label="Depois" value={delta.after} />
              <span
                className={cn(
                  "font-semibold",
                  delta.improved ? "text-[#166534]" : "text-destructive"
                )}
              >
                {delta.improved ? "▼" : "▲"} {Math.abs(Math.round(delta.percent))}%
                {delta.improved ? " de redução" : " de aumento"}
              </span>
            </div>
          )}

          <div className="flex flex-col gap-1.5 border-t border-border pt-5">
            <Label htmlFor="acoes_adicionais">Ações Adicionais (risco residual)</Label>
            {delta?.requiresAdditionalActions && (
              <p className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  O risco residual continua <strong>significativo</strong>. O procedimento
                  (3.6) exige ações adicionais.
                </span>
              </p>
            )}
            <Textarea
              id="acoes_adicionais"
              name="acoes_adicionais"
              value={txt.acoes_adicionais}
              onChange={upd("acoes_adicionais")}
              placeholder='Se não se aplica, escreva "NA"'
              className={cn(delta?.requiresAdditionalActions && "border-destructive")}
            />
          </div>

          <Monitoramento
            suffix="2"
            metodo={item?.monitoramento_metodo2}
            frequencia={item?.monitoramento_frequencia2}
          />
        </div>
      </Secao>

      {/* Aba 6 — Eficácia */}
      <Secao
        id="eficacia"
        numero={num("eficacia")}
        meta={SECOES[SECOES.length - 1]}
        done={isDone("eficacia")}
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="avaliacao_eficacia">
              {isRisk ? "As ações trataram o risco?" : "A oportunidade foi captada?"}
            </Label>
            <Select
              id="avaliacao_eficacia"
              name="avaliacao_eficacia"
              value={txt.avaliacao_eficacia}
              onChange={upd("avaliacao_eficacia")}
            >
              <option value="">Ainda não avaliado</option>
              {Object.entries(EFICACIA_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </Select>
            {txt.avaliacao_eficacia === "NAO_EFICAZ" && (
              <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
                Ação não eficaz: a Organização decide se mantém a busca. Se mantiver,
                estabeleça uma nova ação na seção de tratamento.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="eficacia_observacao">Justificativa / evidência</Label>
            <Textarea
              id="eficacia_observacao"
              name="eficacia_observacao"
              defaultValue={item?.eficacia_observacao ?? ""}
              placeholder="Ex.: Sem acidentes registrados nos 6 meses seguintes."
            />
          </div>

          <label className="flex items-center gap-2 border-t border-border pt-4 text-sm">
            <input
              type="checkbox"
              checked={encerrado}
              onChange={(e) => setEncerrado(e.target.checked)}
              className="h-4 w-4"
            />
            Encerrar este item da matriz
          </label>
        </div>
      </Secao>

      {/* Rodapé fixo */}
      <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card/95 px-4 py-3 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <p className="text-xs text-muted-foreground">
          {faltando.length > 0 ? (
            <>Para salvar, informe {faltando.join(" e ")}.</>
          ) : (
            <>
              Ao salvar, fica registrado: revisão/atualização por <strong>{usuario}</strong> em{" "}
              <strong>{hoje}</strong>.
            </>
          )}
        </p>
        <Button type="submit" disabled={faltando.length > 0}>
          <Save className="h-4 w-4" />
          {item ? "Salvar alterações" : `Salvar ${codigo}`}
        </Button>
      </div>
    </form>
  );
}
