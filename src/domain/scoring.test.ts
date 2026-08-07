import { describe, expect, it } from "vitest";
import {
  calcGut,
  calcVic,
  calcVif,
  compareReassessment,
  evaluateOpportunity,
  evaluateRisk,
  GUT_MAX,
  OPPORTUNITY_SIGN_THRESHOLD,
  opportunitySignificance,
  priorityLevel,
  RISK_SIGN_THRESHOLD,
  riskSignificance,
  riskTotal,
  VIC_MAX,
  VIF_MAX,
} from "./scoring";
import {
  pesoCustoDoRisco,
  pesoInvestimentoNaAcao,
  pesoLucroCessante,
} from "./criteria";

describe("calcGut", () => {
  it("multiplica G × U × T", () => {
    expect(calcGut({ g: 2, u: 3, t: 4 })).toBe(24);
  });

  it("atinge o máximo de 125", () => {
    expect(calcGut({ g: 5, u: 5, t: 5 })).toBe(GUT_MAX);
  });

  it("rejeita pesos fora de 1..5", () => {
    expect(() => calcGut({ g: 0, u: 1, t: 1 })).toThrow(RangeError);
    expect(() => calcGut({ g: 6, u: 1, t: 1 })).toThrow(RangeError);
  });
});

describe("calcVif", () => {
  it("multiplica CR × LC × IA", () => {
    expect(calcVif({ cr: 5, lc: 3, ia: 3 })).toBe(45);
  });

  it("atinge o máximo de 125", () => {
    expect(calcVif({ cr: 5, lc: 5, ia: 5 })).toBe(VIF_MAX);
  });

  it("rejeita pesos fora de 1..5", () => {
    expect(() => calcVif({ cr: 0, lc: 1, ia: 1 })).toThrow(RangeError);
    expect(() => calcVif({ cr: 9, lc: 1, ia: 1 })).toThrow(RangeError);
  });
});

describe("calcVic", () => {
  it("multiplica V × I × C", () => {
    expect(calcVic({ v: 3, i: 3, c: 9 })).toBe(81);
  });

  it("atinge o máximo de 729", () => {
    expect(calcVic({ v: 9, i: 9, c: 9 })).toBe(VIC_MAX);
  });

  it("aceita apenas pesos 1, 3 ou 9", () => {
    expect(() => calcVic({ v: 2, i: 3, c: 9 })).toThrow(RangeError);
    expect(() => calcVic({ v: 5, i: 3, c: 9 })).toThrow(RangeError);
  });
});

describe("riskSignificance — (GxUxT + VIF) >= 72", () => {
  it("respeita exatamente o limiar de 72", () => {
    expect(riskSignificance(36, 36)).toBe("SIGN"); // 72
    expect(riskSignificance(36, 35)).toBe("NSIGN"); // 71
    expect(RISK_SIGN_THRESHOLD).toBe(72);
  });

  it("trata risco não avaliado como NSIGN", () => {
    expect(riskSignificance(null, null)).toBe("NSIGN");
    expect(riskSignificance(0, 0)).toBe("NSIGN");
  });

  it("reproduz as linhas de exemplo da planilha modelo", () => {
    // Item 1 — Falta de pagamento da fatura
    expect(riskSignificance(125, 125)).toBe("SIGN"); // avaliação: 250
    expect(riskSignificance(50, 20)).toBe("NSIGN"); // reavaliação: 70
    // Item 2 — Não atendimento a requisitos legais
    expect(riskSignificance(125, 45)).toBe("SIGN"); // avaliação: 170
    expect(riskSignificance(27, 27)).toBe("NSIGN"); // reavaliação: 54
  });
});

describe("opportunitySignificance — VxIxC >= 81", () => {
  it("respeita exatamente o limiar de 81", () => {
    expect(opportunitySignificance(81)).toBe("SIGN");
    expect(opportunitySignificance(27)).toBe("NSIGN");
    expect(OPPORTUNITY_SIGN_THRESHOLD).toBe(81);
  });

  it("reproduz as linhas de exemplo da planilha modelo", () => {
    // Item 3 — Falência de concorrente: V=3, I=9, C=3 → 81
    expect(opportunitySignificance(calcVic({ v: 3, i: 9, c: 3 }))).toBe("SIGN");
    // Item 4 — Uso de energias renováveis: V=3, I=9, C=1 → 27
    expect(opportunitySignificance(calcVic({ v: 3, i: 9, c: 1 }))).toBe("NSIGN");
  });

  it("trata oportunidade não avaliada como NSIGN", () => {
    expect(opportunitySignificance(null)).toBe("NSIGN");
    expect(opportunitySignificance(0)).toBe("NSIGN");
  });
});

describe("riskTotal", () => {
  it("soma GUT e VIF tratando ausentes como zero", () => {
    expect(riskTotal(125, 45)).toBe(170);
    expect(riskTotal(125, null)).toBe(125);
    expect(riskTotal(null, null)).toBe(0);
  });
});

describe("priorityLevel (faixas padrão sobre o total)", () => {
  it("usa o limiar oficial como fronteira do não significativo", () => {
    expect(priorityLevel(71).level).toBe("NAO_SIGNIFICATIVO");
    expect(priorityLevel(72).level).toBe("MODERADO");
  });

  it("classifica as faixas superiores", () => {
    expect(priorityLevel(124).level).toBe("MODERADO");
    expect(priorityLevel(125).level).toBe("ALTO");
    expect(priorityLevel(250).level).toBe("CRITICO");
  });
});

describe("evaluateRisk", () => {
  it("consolida gut, vif, total, significância e prioridade", () => {
    const r = evaluateRisk({ g: 5, u: 5, t: 5 }, { cr: 5, lc: 3, ia: 3 });
    expect(r.gut).toBe(125);
    expect(r.vif).toBe(45);
    expect(r.total).toBe(170);
    expect(r.significance).toBe("SIGN");
    expect(r.priority.level).toBe("ALTO");
  });
});

describe("evaluateOpportunity", () => {
  it("consolida vic e significância", () => {
    const o = evaluateOpportunity({ v: 9, i: 9, c: 3 });
    expect(o.vic).toBe(243);
    expect(o.significance).toBe("SIGN");
  });
});

describe("compareReassessment", () => {
  it("detecta redução do risco após o tratamento", () => {
    const d = compareReassessment({ gut: 125, vif: 125 }, { gut: 50, vif: 20 });
    expect(d.before).toBe(250);
    expect(d.after).toBe(70);
    expect(d.absolute).toBe(-180);
    expect(d.improved).toBe(true);
    expect(Math.round(d.percent)).toBe(-72);
    expect(d.requiresAdditionalActions).toBe(false);
  });

  it("sinaliza necessidade de ações adicionais quando o residual segue SIGN", () => {
    const d = compareReassessment({ gut: 125, vif: 125 }, { gut: 100, vif: 50 });
    expect(d.after).toBe(150);
    expect(d.improved).toBe(true);
    expect(d.requiresAdditionalActions).toBe(true);
  });
});

describe("conversores de peso do impacto financeiro", () => {
  it("Custo do Risco segue as faixas em R$", () => {
    expect(pesoCustoDoRisco(100_000)).toBe(1);
    expect(pesoCustoDoRisco(999_999)).toBe(2);
    expect(pesoCustoDoRisco(4_999_999)).toBe(3);
    expect(pesoCustoDoRisco(9_999_999)).toBe(4);
    expect(pesoCustoDoRisco(10_000_001)).toBe(5);
  });

  it("Lucro Cessante segue as faixas percentuais", () => {
    expect(pesoLucroCessante(10)).toBe(1);
    expect(pesoLucroCessante(19)).toBe(2);
    expect(pesoLucroCessante(49)).toBe(3);
    expect(pesoLucroCessante(99)).toBe(4);
    expect(pesoLucroCessante(100)).toBe(5);
  });

  it("Investimento na Ação segue as faixas em R$", () => {
    expect(pesoInvestimentoNaAcao(10_000)).toBe(1);
    expect(pesoInvestimentoNaAcao(99_999)).toBe(2);
    expect(pesoInvestimentoNaAcao(499_999)).toBe(3);
    expect(pesoInvestimentoNaAcao(999_999)).toBe(4);
    expect(pesoInvestimentoNaAcao(1_000_001)).toBe(5);
  });
});
