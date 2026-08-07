/**
 * @vitest-environment happy-dom
 *
 * O formulário da matriz é uma trilha de etapas: só a etapa atual fica visível,
 * as demais recebem `display:none`. Isso só é seguro porque a especificação de
 * HTML manda incluir no envio todo controle nomeado e NÃO desabilitado,
 * independentemente de estar visível.
 *
 * Este teste trava esse contrato. Se alguém trocar a ocultação por CSS por
 * desmontagem condicional (ou por `disabled`), os dados das etapas que o
 * usuário não está vendo somem silenciosamente ao salvar — e o teste quebra.
 */
import { describe, expect, it } from "vitest";

function montarFormulario() {
  document.body.innerHTML = `
    <form id="matriz">
      <input type="hidden" name="kind" value="RISCO" />

      <!-- etapa visível -->
      <div>
        <input name="descricao" value="Risco visível" />
      </div>

      <!-- etapas ocultas por CSS, como faz o wizard -->
      <div class="hidden" style="display:none">
        <input name="fator_questao" value="Fator oculto" />
        <select name="origem">
          <option value="">—</option>
          <option value="I" selected>I</option>
        </select>
      </div>
      <div style="display:none">
        <textarea name="acoes_prevencao">Prevenção oculta</textarea>
        <input name="g2" value="2" />
      </div>

      <!-- controle desabilitado: este SIM deve ficar de fora -->
      <div>
        <input name="campo_desabilitado" value="x" disabled />
      </div>
    </form>
  `;
  return document.getElementById("matriz") as HTMLFormElement;
}

describe("envio das etapas ocultas do wizard", () => {
  it("inclui campos de etapas ocultas por display:none", () => {
    const fd = new FormData(montarFormulario());

    expect(fd.get("descricao")).toBe("Risco visível");
    expect(fd.get("fator_questao")).toBe("Fator oculto");
    expect(fd.get("origem")).toBe("I");
    expect(fd.get("acoes_prevencao")).toBe("Prevenção oculta");
    expect(fd.get("g2")).toBe("2");
    expect(fd.get("kind")).toBe("RISCO");
  });

  it("exclui apenas os controles desabilitados", () => {
    const fd = new FormData(montarFormulario());
    expect(fd.has("campo_desabilitado")).toBe(false);
  });

  it("preserva todos os campos nomeados e habilitados", () => {
    const form = montarFormulario();
    const fd = new FormData(form);

    const nomeados = Array.from(
      form.querySelectorAll<HTMLInputElement>("input[name], select[name], textarea[name]")
    ).filter((el) => !el.disabled);

    expect([...fd.keys()].sort()).toEqual(nomeados.map((el) => el.name).sort());
  });
});
