-- =====================================================================
-- "Análise da Ferramenta de Gestão de Risco" + Matriz Modelo Out 2026.
--
-- 1. Módulo CADASTRO: Área, Processo (ampliado), Partes Interessadas,
--    Necessidades e Expectativas (+ Requisitos Vinculados), Fator/Questão,
--    Risco, Oportunidade, Efeito e Responsável. Cadeia encadeada:
--    Parte Interessada → Necessidade → Fator/Questão.
-- 2. Matriz: cabeçalho Área / Gestor / Processo / Responsável, identificador
--    sequencial único por organização (R0001 / O0001), monitoramento das
--    ações (método + frequência) no tratamento e no risco residual.
-- 3. Rastreabilidade: responsável e data da última revisão/atualização.
-- 4. Parâmetros de avaliação por cliente (alterados só pelo administrador).
-- 5. Preferências do dashboard por usuário.
-- =====================================================================

create type monitoramento_frequencia as enum ('MENSAL', 'TRIMESTRAL', 'SEMESTRAL', 'ANUAL');
create type requisito_tipo as enum ('LEGAL', 'NORMATIVO');

-- ---------------------------------------------------------------------
-- Usuários (simulados): e-mail no vínculo; user_id deixa de ser obrigatório
-- enquanto o app não tiver login real.
-- ---------------------------------------------------------------------
alter table memberships alter column user_id drop not null;
alter table memberships add column email text;

-- ---------------------------------------------------------------------
-- Cadastro de Área
-- ---------------------------------------------------------------------
create table areas (
  id                  uuid primary key default gen_random_uuid(),
  org_id              uuid not null references organizations(id) on delete cascade,
  nome                text not null,
  descricao           text,
  gestor              text,
  cargo               text,
  email               text,  -- alertas de prazos e novas ações
  celular             text,
  data_inicio_gestao  date,
  created_at          timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Cadastro de Processo — vinculado à área. O "Nº de registro" sai do
-- formulário (a rastreabilidade passa a ser pelo número do risco); a coluna
-- é mantida apenas como identificação do documento no relatório.
-- ---------------------------------------------------------------------
alter table processes
  add column area_id            uuid references areas(id) on delete set null,
  add column cargo              text,
  add column email              text,
  add column celular            text,
  add column data_inicio_gestao date;

-- ---------------------------------------------------------------------
-- Partes Interessadas → Necessidades → Fatores
-- ---------------------------------------------------------------------
create table partes_interessadas (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  nome        text not null,
  descricao   text,
  created_at  timestamptz not null default now()
);

create table necessidades (
  id                     uuid primary key default gen_random_uuid(),
  org_id                 uuid not null references organizations(id) on delete cascade,
  parte_id               uuid not null references partes_interessadas(id) on delete cascade,
  descricao              text not null,
  requisitos_vinculados  boolean not null default false,
  created_at             timestamptz not null default now()
);

create table requisitos (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references organizations(id) on delete cascade,
  necessidade_id  uuid not null references necessidades(id) on delete cascade,
  tipo            requisito_tipo not null default 'LEGAL',
  descricao       text not null,
  created_at      timestamptz not null default now()
);

create table fatores (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references organizations(id) on delete cascade,
  necessidade_id  uuid not null references necessidades(id) on delete cascade,
  descricao       text not null,
  origem          origem_tipo not null,
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Catálogo de Riscos / Oportunidades e de Efeitos
-- ---------------------------------------------------------------------
create table catalogo (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  kind        item_kind not null,
  nome        text not null,
  descricao   text,
  created_at  timestamptz not null default now()
);

create table efeitos (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  kind        item_kind not null,
  descricao   text not null,
  created_at  timestamptz not null default now()
);

-- Responsáveis por risco/oportunidade cadastrados manualmente. Gestores de
-- área e responsáveis por processo entram na lista automaticamente — a
-- aplicação une as três fontes (src/lib/cadastros.ts), sem duplicar dados.
create table responsaveis (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  nome        text not null,
  cargo       text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Matriz: vínculos com os cadastros, identificador e monitoramento.
-- As colunas de texto (partes_interessadas, descricao, efeito…) passam a ser
-- o retrato do cadastro no momento do salvamento.
-- ---------------------------------------------------------------------
alter table risk_items
  add column area_id         uuid references areas(id) on delete set null,
  add column parte_id        uuid references partes_interessadas(id) on delete set null,
  add column necessidade_id  uuid references necessidades(id) on delete set null,
  add column fator_id        uuid references fatores(id) on delete set null,
  add column catalogo_id     uuid references catalogo(id) on delete set null,
  add column efeito_id       uuid references efeitos(id) on delete set null,
  add column descricao_detalhe text,

  -- Identificador sequencial por organização e tipo: R0001 / O0001.
  add column seq integer,

  -- Monitoramento das ações (tratamento do risco ou da oportunidade)
  add column monitoramento_metodo      text,
  add column monitoramento_frequencia  monitoramento_frequencia,
  -- Monitoramento das ações adicionais (risco residual)
  add column monitoramento_metodo2     text,
  add column monitoramento_frequencia2 monitoramento_frequencia,

  -- Rastreabilidade da revisão/atualização (login + data do sistema)
  add column revisado_por  text,
  add column revisado_em   timestamptz;

-- Numera os itens já existentes na ordem de criação.
with numerados as (
  select id, row_number() over (partition by org_id, kind order by created_at, id) as n
  from risk_items
)
update risk_items r set seq = numerados.n from numerados where numerados.id = r.id;

update risk_items set revisado_em = updated_at where revisado_em is null;

alter table risk_items alter column seq set not null;
create unique index risk_items_seq_unq on risk_items (org_id, kind, seq);

-- O número é gerado no salvamento (nunca reservado ao abrir o formulário),
-- serializado por organização para não haver duplicidade.
create or replace function set_risk_item_seq()
returns trigger language plpgsql as $$
begin
  if new.seq is null then
    perform pg_advisory_xact_lock(hashtext(new.org_id::text || new.kind::text));
    select coalesce(max(seq), 0) + 1 into new.seq
      from risk_items where org_id = new.org_id and kind = new.kind;
  end if;
  return new;
end; $$;

create trigger trg_risk_items_seq
  before insert on risk_items
  for each row execute function set_risk_item_seq();

-- O tipo (R/O) não muda depois de numerado.
create or replace function lock_risk_item_kind()
returns trigger language plpgsql as $$
begin
  new.kind = old.kind;
  new.seq = old.seq;
  return new;
end; $$;

create trigger trg_risk_items_lock_kind
  before update on risk_items
  for each row execute function lock_risk_item_kind();

-- ---------------------------------------------------------------------
-- Backfill dos cadastros a partir dos textos já lançados na matriz.
-- ---------------------------------------------------------------------
insert into partes_interessadas (org_id, nome)
  select distinct org_id, partes_interessadas from risk_items
  where partes_interessadas is not null;

update risk_items r set parte_id = p.id
  from partes_interessadas p
  where p.org_id = r.org_id and p.nome = r.partes_interessadas;

insert into necessidades (org_id, parte_id, descricao)
  select distinct org_id, parte_id, necessidades from risk_items
  where parte_id is not null and necessidades is not null;

update risk_items r set necessidade_id = n.id
  from necessidades n
  where n.parte_id = r.parte_id and n.descricao = r.necessidades;

insert into fatores (org_id, necessidade_id, descricao, origem)
  select distinct on (necessidade_id, fator_questao)
    org_id, necessidade_id, fator_questao, coalesce(origem, 'I'::origem_tipo)
  from risk_items
  where necessidade_id is not null and fator_questao is not null;

update risk_items r set fator_id = f.id
  from fatores f
  where f.necessidade_id = r.necessidade_id and f.descricao = r.fator_questao;

insert into catalogo (org_id, kind, nome)
  select distinct org_id, kind, descricao from risk_items where descricao <> '';

update risk_items r set catalogo_id = c.id
  from catalogo c
  where c.org_id = r.org_id and c.kind = r.kind and c.nome = r.descricao;

insert into efeitos (org_id, kind, descricao)
  select distinct org_id, kind, efeito from risk_items where efeito is not null;

update risk_items r set efeito_id = e.id
  from efeitos e
  where e.org_id = r.org_id and e.kind = r.kind and e.descricao = r.efeito;

-- ---------------------------------------------------------------------
-- Parâmetros de avaliação por cliente. Sem linha = padrão do procedimento.
-- Só o Administrador do Sistema altera (verificado na aplicação).
-- ---------------------------------------------------------------------
create table criteria_overrides (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  criterio    text not null,   -- GRAVIDADE, URGENCIA, …, CUSTO
  peso        integer not null,
  parametro   text not null,
  descricao   text not null,
  updated_at  timestamptz not null default now(),
  unique (org_id, criterio, peso)
);

-- ---------------------------------------------------------------------
-- Preferências do dashboard por usuário
-- ---------------------------------------------------------------------
create table user_preferences (
  id                 uuid primary key default gen_random_uuid(),
  org_id             uuid not null references organizations(id) on delete cascade,
  membership_id      uuid not null references memberships(id) on delete cascade,
  dashboard_widgets  text[] not null,
  updated_at         timestamptz not null default now(),
  unique (membership_id)
);

-- ---------------------------------------------------------------------
-- Índices e RLS
-- ---------------------------------------------------------------------
create index on areas (org_id);
create index on processes (area_id);
create index on necessidades (parte_id);
create index on requisitos (necessidade_id);
create index on fatores (necessidade_id);
create index on catalogo (org_id, kind);
create index on efeitos (org_id, kind);

do $$
declare tbl text;
begin
  foreach tbl in array array[
    'areas','partes_interessadas','necessidades','requisitos','fatores',
    'catalogo','efeitos','responsaveis','criteria_overrides','user_preferences'
  ] loop
    execute format($f$
      alter table %1$s enable row level security;
      create policy %1$s_select on %1$s for select
        using (org_id in (select current_user_org_ids()));
      create policy %1$s_insert on %1$s for insert to authenticated
        with check (org_id in (select current_user_org_ids()));
      create policy %1$s_update on %1$s for update
        using (org_id in (select current_user_org_ids()));
      create policy %1$s_delete on %1$s for delete
        using (org_id in (select current_user_org_ids()));
    $f$, tbl);
  end loop;
end $$;
