-- =====================================================================
-- Alinhamento com a Matriz FRXXXX (Modelo Jun 2026) e o procedimento
-- "Gerenciamento de Riscos e Oportunidades" Rev. 02.
--
-- 1. Impacto Financeiro passa a ser avaliado por PESOS 1..5
--    (Custo do Risco, Lucro Cessante, Investimento na Ação) e o VIF é o
--    produto dos três. Os antigos campos em R$ são preservados como
--    "_valor" — servem de memória de cálculo do peso, não entram na conta.
-- 2. Significância do risco = (GxUxT + VIF) >= 72.
--    Significância da oportunidade = VxIxC >= 81.
-- 3. Origem passa a ser I (interna) / E (externa).
-- 4. Avaliação da eficácia passa a ser Ação Eficaz / Ação Não Eficaz.
-- =====================================================================

create type origem_tipo as enum ('I', 'E');
create type eficacia_avaliacao as enum ('EFICAZ', 'NAO_EFICAZ');

-- ---------------------------------------------------------------------
-- 1. Impacto Financeiro — avaliação
-- ---------------------------------------------------------------------
alter table risk_items rename column custo_do_risco       to custo_do_risco_valor;
alter table risk_items rename column lucro_cessante       to lucro_cessante_valor;
alter table risk_items rename column investimento_em_acao to investimento_em_acao_valor;

comment on column risk_items.custo_do_risco_valor is
  'Memória de cálculo em R$ do peso "cr". Não participa do VIF.';
comment on column risk_items.lucro_cessante_valor is
  'Memória de cálculo em % do lucro previsto do peso "lc". Não participa do VIF.';
comment on column risk_items.investimento_em_acao_valor is
  'Memória de cálculo em R$ do peso "ia". Não participa do VIF.';

alter table risk_items
  add column cr integer check (cr between 1 and 5),
  add column lc integer check (lc between 1 and 5),
  add column ia integer check (ia between 1 and 5),
  add column vif integer generated always as
    (coalesce(cr, 0) * coalesce(lc, 0) * coalesce(ia, 0)) stored;

-- ---------------------------------------------------------------------
-- 2. Impacto Financeiro — reavaliação (risco residual)
-- ---------------------------------------------------------------------
alter table risk_items rename column custo_do_risco2       to custo_do_risco2_valor;
alter table risk_items rename column lucro_cessante2       to lucro_cessante2_valor;
alter table risk_items rename column investimento_em_acao2 to investimento_em_acao2_valor;

alter table risk_items
  add column cr2 integer check (cr2 between 1 and 5),
  add column lc2 integer check (lc2 between 1 and 5),
  add column ia2 integer check (ia2 between 1 and 5),
  add column vif2 integer generated always as
    (coalesce(cr2, 0) * coalesce(lc2, 0) * coalesce(ia2, 0)) stored;

-- ---------------------------------------------------------------------
-- 3. Pontuação total do risco — base da significância (limiar 72)
-- ---------------------------------------------------------------------
alter table risk_items
  add column total integer generated always as (
    coalesce(g, 0) * coalesce(u, 0) * coalesce(t, 0)
    + coalesce(cr, 0) * coalesce(lc, 0) * coalesce(ia, 0)
  ) stored,
  add column total2 integer generated always as (
    coalesce(g2, 0) * coalesce(u2, 0) * coalesce(t2, 0)
    + coalesce(cr2, 0) * coalesce(lc2, 0) * coalesce(ia2, 0)
  ) stored;

comment on column risk_items.total is
  'GxUxT + VIF. SIGN quando >= 72 (procedimento item 3.3.7).';
comment on column risk_items.total2 is
  'GxUxT + VIF da reavaliação. SIGN quando >= 72 (procedimento item 3.5.7).';

-- ---------------------------------------------------------------------
-- 4. Origem: I (interna) / E (externa)
-- ---------------------------------------------------------------------
alter table risk_items
  alter column origem type origem_tipo
  using (
    case
      when origem is null then null
      when upper(left(trim(origem), 1)) = 'I' then 'I'
      when upper(left(trim(origem), 1)) = 'E' then 'E'
    end
  )::origem_tipo;

-- ---------------------------------------------------------------------
-- 5. Avaliação da eficácia: Ação Eficaz / Ação Não Eficaz + observação
-- ---------------------------------------------------------------------
alter table risk_items rename column avaliacao_eficacia to eficacia_observacao;

alter table risk_items
  add column avaliacao_eficacia eficacia_avaliacao;

comment on column risk_items.eficacia_observacao is
  'Justificativa/evidência da avaliação da eficácia (procedimento item 3.9).';

-- ---------------------------------------------------------------------
-- 6. Índices de priorização
-- ---------------------------------------------------------------------
create index on risk_items (org_id, total desc);
create index on risk_items (org_id, vic desc);
