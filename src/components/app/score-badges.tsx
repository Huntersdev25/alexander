import { Badge } from "@/components/ui/badge";
import { priorityLevel, type PriorityBand } from "@/domain/scoring";
import { SIGNIFICANCE_LABELS, type Significance } from "@/domain/types";

export function SignificanceBadge({
  value,
  full,
}: {
  value: Significance;
  /** Exibe o rótulo por extenso ("Significativo") em vez da sigla. */
  full?: boolean;
}) {
  const isSign = value === "SIGN";
  return (
    <Badge
      title={SIGNIFICANCE_LABELS[value]}
      className={
        isSign ? "bg-[#fee2e2] text-[#991b1b]" : "bg-[#dcfce7] text-[#166534]"
      }
    >
      {full ? SIGNIFICANCE_LABELS[value] : value}
    </Badge>
  );
}

/**
 * Faixa de prioridade sobre a pontuação TOTAL do risco (GxUxT + VIF).
 * A fronteira "Não Significativo → Moderado" é o limiar oficial de 72.
 */
export function PriorityBadge({
  total,
  bands,
}: {
  total: number;
  bands?: PriorityBand[];
}) {
  const band = priorityLevel(total, bands);
  return (
    <Badge
      title={`GxUxT + VIF = ${total}`}
      style={{ backgroundColor: band.color, color: "#fff" }}
    >
      {band.label} ({total})
    </Badge>
  );
}

export function ScorePill({
  label,
  value,
  title,
}: {
  label: string;
  value: number | string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-0.5 text-xs"
    >
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold">{value}</span>
    </span>
  );
}
