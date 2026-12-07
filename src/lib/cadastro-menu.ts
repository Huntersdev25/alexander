import { CADASTROS } from "./cadastro-defs";

/** Submenu "Cadastro" da barra lateral, na ordem do documento de análise. */
export const CADASTRO_MENU = CADASTROS.map((d) => ({ slug: d.slug, label: d.label }));
