-- =====================================================================
-- Sistema de Auditoria de Riscos e Oportunidades — Schema inicial
-- Multi-tenant por organização, isolado via RLS.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
create type item_kind as enum ('RISCO', 'OPORTUNIDADE');
create type significance as enum ('SIGN', 'NSIGN');
create type risk_treatment_option as enum ('ER', 'AR', 'EF', 'MP', 'CR', 'RR');
create type item_stage as enum (
  'IDENTIFICACAO',
  'AVALIACAO',
  'TRATAMENTO',
  'REAVALIACAO',
  'EFICACIA',
  'ENCERRADO'
);
create type org_role as enum ('ADMIN', 'ELABORADOR', 'VERIFICADOR', 'APROVADOR', 'LEITOR');
create type action_status as enum ('PENDENTE', 'EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA');

-- ---------------------------------------------------------------------
-- Organizações (tenant)
-- ---------------------------------------------------------------------
create table organizations (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  sgi         text,                  -- Sistema de Gestão Integrada
  setor       text,                  -- Setor responsável
  plano       text not null default 'starter',
  created_at  timestamptz not null default now()
);

-- Vínculo usuário <-> organização (membership)
create table memberships (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  nome        text,
  role        org_role not null default 'ELABORADOR',
  created_at  timestamptz not null default now(),
  unique (org_id, user_id)
);

-- ---------------------------------------------------------------------
-- Processos auditados
-- ---------------------------------------------------------------------
create table processes (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references organizations(id) on delete cascade,
  nome            text not null,
  responsavel     text,
  descricao       text,
  registro        text default 'FRXXXX', -- Nº de registro do documento
  rev             integer not null default 0,
  data_atualizacao date default current_date,
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Itens de risco / oportunidade (uma linha da matriz FRXXXX)
-- ---------------------------------------------------------------------
create table risk_items (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references organizations(id) on delete cascade,
  process_id    uuid not null references processes(id) on delete cascade,
  item_num      integer,            -- número sequencial do item

  -- Bloco 1 — Contexto Organizacional
  partes_interessadas text,
  necessidades        text,
  fator_questao       text,         -- fator/questão que leva ao risco/oportunidade
  origem              text,

  -- Bloco 2 — Identificação
  kind        item_kind not null,
  descricao   text not null,
  efeito      text,

  -- Bloco 3 — Avaliação GUT (riscos)
  g integer check (g between 1 and 5),
  u integer check (u between 1 and 5),
  t integer check (t between 1 and 5),
  gut integer generated always as (coalesce(g,0) * coalesce(u,0) * coalesce(t,0)) stored,

  -- Campos financeiros
  custo_do_risco       numeric(14,2),
  lucro_cessante       numeric(14,2),
  investimento_em_acao numeric(14,2),

  -- Bloco 4 — Tratamento (riscos)
  treatment_option  risk_treatment_option,
  acoes_prevencao   text,
  acoes_mitigacao   text,

  -- Bloco 5 — Reavaliação (riscos)
  g2 integer check (g2 between 1 and 5),
  u2 integer check (u2 between 1 and 5),
  t2 integer check (t2 between 1 and 5),
  gut2 integer generated always as (coalesce(g2,0) * coalesce(u2,0) * coalesce(t2,0)) stored,
  custo_do_risco2       numeric(14,2),
  lucro_cessante2       numeric(14,2),
  investimento_em_acao2 numeric(14,2),
  acoes_adicionais      text,

  -- Bloco 6 — Avaliação VIC (oportunidades). Pesos válidos: 1, 3, 9.
  v integer check (v in (1,3,9)),
  i integer check (i in (1,3,9)),
  c integer check (c in (1,3,9)),
  vic integer generated always as (coalesce(v,0) * coalesce(i,0) * coalesce(c,0)) stored,

  -- Bloco 7 — Tratamento (oportunidades)
  acoes_captacao text,

  -- Bloco 8 — Eficácia
  avaliacao_eficacia text,

  stage      item_stage not null default 'IDENTIFICACAO',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Ações (prazos e responsáveis) — alimenta notificações
-- ---------------------------------------------------------------------
create table actions (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  item_id     uuid not null references risk_items(id) on delete cascade,
  descricao   text not null,
  responsavel text,
  prazo       date,
  status      action_status not null default 'PENDENTE',
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Histórico de revisões do documento (conformidade ISO)
-- ---------------------------------------------------------------------
create table revisions (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references organizations(id) on delete cascade,
  process_id  uuid not null references processes(id) on delete cascade,
  rev         integer not null,
  data        date not null default current_date,
  descricao   text,
  elaborador  text,
  verificador text,
  aprovador   text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Índices
-- ---------------------------------------------------------------------
create index on memberships (user_id);
create index on processes (org_id);
create index on risk_items (org_id, process_id);
create index on actions (org_id, item_id);
create index on actions (prazo) where status in ('PENDENTE','EM_ANDAMENTO');
create index on revisions (org_id, process_id);

-- ---------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

create trigger trg_risk_items_updated
  before update on risk_items
  for each row execute function set_updated_at();

-- =====================================================================
-- Row Level Security — isolamento por organização
-- =====================================================================

-- Função auxiliar: organizações às quais o usuário atual pertence.
create or replace function current_user_org_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select org_id from memberships where user_id = auth.uid();
$$;

alter table organizations enable row level security;
alter table memberships  enable row level security;
alter table processes    enable row level security;
alter table risk_items   enable row level security;
alter table actions      enable row level security;
alter table revisions    enable row level security;

-- organizations: membro vê/edita sua org
create policy org_select on organizations for select
  using (id in (select current_user_org_ids()));
create policy org_update on organizations for update
  using (id in (select current_user_org_ids()));
-- qualquer usuário autenticado pode criar uma organização (onboarding)
create policy org_insert on organizations for insert to authenticated
  with check (true);

-- memberships: usuário vê membros das suas orgs; vê/gerencia seu próprio vínculo
create policy mem_select on memberships for select
  using (org_id in (select current_user_org_ids()) or user_id = auth.uid());
create policy mem_insert on memberships for insert to authenticated
  with check (user_id = auth.uid() or org_id in (select current_user_org_ids()));
create policy mem_update on memberships for update
  using (org_id in (select current_user_org_ids()));
create policy mem_delete on memberships for delete
  using (org_id in (select current_user_org_ids()));

-- Macro de políticas padrão (select/insert/update/delete) por org_id
do $$
declare tbl text;
begin
  foreach tbl in array array['processes','risk_items','actions','revisions'] loop
    execute format($f$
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
