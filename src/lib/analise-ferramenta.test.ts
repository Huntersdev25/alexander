import { describe, expect, it } from "vitest";
import { itemCode, itemLabel } from "@/domain/types";
import { CRITERIOS, GRAVIDADE, resolveCriteria } from "@/domain/criteria";
import {
  applyFilters,
  fieldsFor,
  OPP_ORDER,
  parseFields,
  parseFilters,
  parseTrace,
  RISK_ORDER,
} from "@/lib/report";
import { createMockClient } from "@/lib/mock/client";
import { store } from "@/lib/mock/store";
import type { RiskItem } from "@/lib/types/database";

describe("identificador do item", () => {
  it("formata R0001 / O0001 e Risco #01 / Oportunidade #01", () => {
    expect(itemCode("RISCO", 1)).toBe("R0001");
    expect(itemCode("OPORTUNIDADE", 27)).toBe("O0027");
    expect(itemLabel("RISCO", 1)).toBe("Risco #01");
    expect(itemLabel("OPORTUNIDADE", 12)).toBe("Oportunidade #12");
  });
});

describe("parâmetros de avaliação por cliente", () => {
  it("sem alterações usa o padrão do procedimento", () => {
    const { criteria, customized } = resolveCriteria([]);
    expect(criteria.GRAVIDADE).toEqual(GRAVIDADE);
    expect(customized.size).toBe(0);
    expect(Object.keys(criteria)).toHaveLength(CRITERIOS.length);
  });

  it("aplica só a linha alterada e marca o critério como personalizado", () => {
    const { criteria, customized } = resolveCriteria([
      { criterio: "CUSTO_DO_RISCO", peso: 1, parametro: "Até R$ 50.000,00", descricao: "x" },
    ]);
    expect(criteria.CUSTO_DO_RISCO[0].parametro).toBe("Até R$ 50.000,00");
    expect(criteria.CUSTO_DO_RISCO[1].parametro).toContain("100.000");
    expect([...customized]).toEqual(["CUSTO_DO_RISCO"]);
  });
});

describe("relatório", () => {
  it("segue a ordem de campos do documento de análise", () => {
    expect(RISK_ORDER.slice(0, 17)).toEqual([
      "partes", "necessidades", "fator", "origem", "descricao", "efeito",
      "avaliacao", "significancia", "opcao", "prevencao", "mitigacao",
      "metodo", "frequencia", "reavaliacao", "adicionais", "metodo2", "frequencia2",
    ]);
    expect(OPP_ORDER).toEqual([
      "partes", "necessidades", "fator", "origem", "descricao", "efeito",
      "avaliacao", "significancia", "captacao", "metodo", "frequencia", "eficacia",
    ]);
  });

  it("filtra os campos escolhidos mantendo a ordem por tipo", () => {
    const sel = parseFields(new URLSearchParams("campos=efeito&campos=partes&campos=opcao"));
    expect(fieldsFor("RISCO", sel).map((f) => f.key)).toEqual(["partes", "efeito", "opcao"]);
    expect(fieldsFor("OPORTUNIDADE", sel).map((f) => f.key)).toEqual(["partes", "efeito"]);
  });

  it("sem campos escolhidos, inclui todos; campos desconhecidos são ignorados", () => {
    expect(parseFields(new URLSearchParams("campos=xyz")).size).toBeGreaterThan(15);
  });

  it("rastreabilidade: padrão incluída; caixa desmarcada envia só o 0 oculto", () => {
    expect(parseTrace(new URLSearchParams(""))).toBe(true);
    expect(parseTrace(new URLSearchParams("rastreabilidade=0&rastreabilidade=1"))).toBe(true);
    expect(parseTrace(new URLSearchParams("rastreabilidade=0"))).toBe(false);
  });

  it("filtra por tipo, processo e significância vigente (residual)", () => {
    const items = store.risk_items as RiskItem[];
    const f = parseFilters(new URLSearchParams("tipo=RISCO&significancia=SIGN"));
    const out = applyFilters(items, f, store.processes);
    // O item 1 é SIGN na avaliação, mas NSIGN após a reavaliação: fica de fora.
    expect(out.every((i) => i.kind === "RISCO")).toBe(true);
    expect(out.map((i) => i.descricao)).not.toContain("Atraso na entrega do Serviço");
    expect(parseFilters(new URLSearchParams("estagio=INVALIDO")).estagio).toBe("");
  });
});

describe("numeração automática (espelho do gatilho do banco)", () => {
  it("gera o próximo número por organização e tipo, e trava tipo e número no update", async () => {
    const db = createMockClient();
    const org = store.organizations[0].id;
    const maxR = Math.max(...store.risk_items.filter((i) => i.kind === "RISCO").map((i) => i.seq));

    const { data } = (await db
      .from("risk_items")
      .insert({ org_id: org, process_id: store.processes[0].id, kind: "RISCO", descricao: "Teste" })
      .select("id")
      .single()) as unknown as { data: { id: string; seq: number } };
    expect(data.seq).toBe(maxR + 1);

    await db.from("risk_items").update({ kind: "OPORTUNIDADE", seq: 999 }).eq("id", data.id);
    const row = store.risk_items.find((i) => i.id === data.id)!;
    expect(row.kind).toBe("RISCO");
    expect(row.seq).toBe(maxR + 1);

    await db.from("risk_items").delete().eq("id", data.id);
  });
});

describe("cadeia de cadastros do modo demonstração", () => {
  it("cada item semeado aponta para parte → necessidade → fator coerentes", () => {
    for (const i of store.risk_items) {
      const nec = store.necessidades.find((n) => n.id === i.necessidade_id)!;
      const fat = store.fatores.find((f) => f.id === i.fator_id)!;
      expect(nec.parte_id).toBe(i.parte_id);
      expect(fat.necessidade_id).toBe(nec.id);
      expect(fat.origem).toBe(i.origem);
    }
  });
});
