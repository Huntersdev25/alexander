import ExcelJS from "exceljs";
import { getWorkspace } from "@/lib/auth";
import { describeFilters, loadReport } from "@/lib/report-server";
import { FIELDS, OPP_ORDER, RISK_ORDER, TRACE, type ReportRow } from "@/lib/report";
import { itemCode } from "@/domain/types";
import { opportunitySignificance, riskSignificance } from "@/domain/scoring";
import type { ItemKind } from "@/lib/types/database";

type Cell = string | number | null;
interface Col {
  header: string;
  width: number;
  value: (r: ReportRow) => Cell;
}

const n = (v: number | null) => v ?? null;

/**
 * Colunas da planilha para um tipo, na ordem do relatório. As avaliações são
 * abertas em colunas numéricas, como na matriz original (Modelo Out 2026).
 */
function columns(kind: ItemKind, selected: Set<string>, trace: boolean): Col[] {
  const cols: Col[] = [
    { header: "Identificador", width: 12, value: (r) => itemCode(r.item.kind, r.item.seq) },
    { header: kind === "RISCO" ? "Risco" : "Oportunidade", width: 34, value: (r) => r.item.descricao },
    { header: "Área", width: 18, value: (r) => r.area?.nome ?? null },
    { header: "Gestor da Área", width: 20, value: (r) => r.area?.gestor ?? null },
    { header: "Processo", width: 24, value: (r) => r.processo?.nome ?? null },
    { header: "Responsável pelo Processo", width: 22, value: (r) => r.processo?.responsavel ?? null },
  ];

  for (const key of kind === "RISCO" ? RISK_ORDER : OPP_ORDER) {
    if (!selected.has(key)) continue;
    if (key === "avaliacao" && kind === "RISCO") {
      cols.push(
        { header: "G", width: 5, value: (r) => n(r.item.g) },
        { header: "U", width: 5, value: (r) => n(r.item.u) },
        { header: "T", width: 5, value: (r) => n(r.item.t) },
        { header: "GxUxT", width: 8, value: (r) => r.item.gut || null },
        { header: "Custo do Risco", width: 8, value: (r) => n(r.item.cr) },
        { header: "Lucro Cessante", width: 8, value: (r) => n(r.item.lc) },
        { header: "Investimento na Ação", width: 8, value: (r) => n(r.item.ia) },
        { header: "VIF (CRxLCxIA)", width: 8, value: (r) => r.item.vif || null }
      );
    } else if (key === "avaliacao") {
      cols.push(
        { header: "Viabilidade", width: 8, value: (r) => n(r.item.v) },
        { header: "Impacto", width: 8, value: (r) => n(r.item.i) },
        { header: "Custo", width: 8, value: (r) => n(r.item.c) },
        { header: "VxIxC", width: 8, value: (r) => r.item.vic || null }
      );
    } else if (key === "significancia") {
      cols.push(
        kind === "RISCO"
          ? { header: "GxUxT + VIF", width: 9, value: (r) => r.item.total || null }
          : { header: "Pontuação", width: 9, value: (r) => r.item.vic || null },
        {
          header: "Significância",
          width: 12,
          value: (r) =>
            kind === "RISCO"
              ? r.item.total
                ? riskSignificance(r.item.gut, r.item.vif)
                : null
              : r.item.vic
                ? opportunitySignificance(r.item.vic)
                : null,
        }
      );
    } else if (key === "reavaliacao") {
      cols.push(
        { header: "G (reav.)", width: 6, value: (r) => n(r.item.g2) },
        { header: "U (reav.)", width: 6, value: (r) => n(r.item.u2) },
        { header: "T (reav.)", width: 6, value: (r) => n(r.item.t2) },
        { header: "GxUxT (reav.)", width: 8, value: (r) => r.item.gut2 || null },
        { header: "CR (reav.)", width: 6, value: (r) => n(r.item.cr2) },
        { header: "LC (reav.)", width: 6, value: (r) => n(r.item.lc2) },
        { header: "IA (reav.)", width: 6, value: (r) => n(r.item.ia2) },
        { header: "VIF (reav.)", width: 8, value: (r) => r.item.vif2 || null },
        { header: "GxUxT + VIF (reav.)", width: 9, value: (r) => r.item.total2 || null },
        {
          header: "Significância (reav.)",
          width: 12,
          value: (r) => (r.item.total2 ? riskSignificance(r.item.gut2, r.item.vif2) : null),
        }
      );
    } else {
      const f = FIELDS[key];
      const residual = key === "metodo2" || key === "frequencia2";
      cols.push({
        header: f.label(kind) + (residual ? " (residual)" : ""),
        width: key.startsWith("frequencia") || key === "origem" ? 14 : 36,
        value: f.value,
      });
    }
  }

  if (trace) {
    for (const t of Object.values(TRACE)) cols.push({ header: t.label, width: 26, value: t.value });
  }
  return cols;
}

function addSheet(
  wb: ExcelJS.Workbook,
  kind: ItemKind,
  rows: ReportRow[],
  selected: Set<string>,
  trace: boolean,
  titulo: string[]
) {
  const ws = wb.addWorksheet(kind === "RISCO" ? "Riscos" : "Oportunidades", {
    views: [{ state: "frozen", ySplit: titulo.length + 2, xSplit: 2 }],
  });
  const cols = columns(kind, selected, trace);
  ws.columns = cols.map((c) => ({ width: c.width }));

  titulo.forEach((t, idx) => {
    const row = ws.addRow([t]);
    row.font = idx === 0 ? { bold: true, size: 13 } : { size: 10 };
  });
  ws.addRow([]);

  const header = ws.addRow(cols.map((c) => c.header));
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  header.height = 32;
  header.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F4C81" } };
    cell.border = { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } };
  });

  for (const r of rows) {
    const row = ws.addRow(cols.map((c) => c.value(r)));
    row.alignment = { vertical: "top", wrapText: true };
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.border = { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } };
      if (cell.value === "SIGN" || cell.value === "NSIGN") {
        const sign = cell.value === "SIGN";
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: sign ? "FFFEE2E2" : "FFDCFCE7" } };
        cell.font = { bold: true, color: { argb: sign ? "FF991B1B" : "FF166534" } };
        cell.alignment = { horizontal: "center", vertical: "top" };
      }
    });
  }

  ws.autoFilter = {
    from: { row: titulo.length + 2, column: 1 },
    to: { row: titulo.length + 2, column: cols.length },
  };
}

export async function GET(request: Request) {
  const { org } = await getWorkspace();
  const params = new URL(request.url).searchParams;
  const { cad, filters, rows, fields, trace } = await loadReport(org.id, params);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Sistema de Gestão de Riscos e Oportunidades";
  wb.created = new Date();

  const titulo = [
    "Matriz de Gerenciamento de Riscos e Oportunidades",
    `${org.nome} · SGI: ${org.sgi ?? "—"}`,
    describeFilters(filters, cad),
    `Exportado em ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`,
  ];

  const riscos = rows.filter((r) => r.item.kind === "RISCO");
  const oportunidades = rows.filter((r) => r.item.kind === "OPORTUNIDADE");
  if (filters.tipo !== "OPORTUNIDADE") addSheet(wb, "RISCO", riscos, fields, trace, titulo);
  if (filters.tipo !== "RISCO") addSheet(wb, "OPORTUNIDADE", oportunidades, fields, trace, titulo);

  const buffer = await wb.xlsx.writeBuffer();
  const data = new Date().toISOString().slice(0, 10);
  return new Response(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="matriz-riscos-oportunidades-${data}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
