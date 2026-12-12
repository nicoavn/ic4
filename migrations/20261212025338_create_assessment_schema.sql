-- create assessment schema
-- Concept hierarchy, public questions, protected evaluation, attempts/answers + RLS.

create schema if not exists private;

-- ---------------------------------------------------------------------------
-- Curriculum concepts (groups + subconcepts)
-- ---------------------------------------------------------------------------
create table public.concept (
  id text primary key,
  parent_id text references public.concept (id) on delete cascade,
  kind text not null check (kind in ('group', 'subconcept')),
  title text not null,
  description text not null default '',
  sort_order integer not null default 0,
  study_priority integer not null default 50,
  dependencies jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  constraint concept_group_parent_null check (
    (kind = 'group' and parent_id is null)
    or (kind = 'subconcept' and parent_id is not null)
  )
);

create index concept_parent_idx on public.concept (parent_id);
create index concept_kind_sort_idx on public.concept (kind, sort_order);

alter table public.concept enable row level security;

create policy "concept_select_authenticated"
  on public.concept for select to authenticated
  using (true);

-- Curriculum is read-only for clients; seeds/migrations write as amplify_admin.
grant select on public.concept to authenticated;

-- ---------------------------------------------------------------------------
-- Public question content (never store answer keys here)
-- ---------------------------------------------------------------------------
create table public.question (
  id text primary key,
  concept_group_id text not null references public.concept (id),
  subconcept_id text not null references public.concept (id),
  level smallint not null check (level in (1, 2, 3)),
  type text not null check (
    type in (
      'single',
      'multi_select',
      'incorrect_assumption',
      'trade_off',
      'consequence',
      'ranking'
    )
  ),
  prompt text not null,
  scenario text not null default '',
  options jsonb not null default '[]'::jsonb,
  bank_version text not null default '0',
  created_at timestamptz not null default now(),
  constraint question_options_is_array check (jsonb_typeof(options) = 'array')
);

create index question_subconcept_level_idx
  on public.question (subconcept_id, level);
create index question_group_idx on public.question (concept_group_id);

alter table public.question enable row level security;

create policy "question_select_authenticated"
  on public.question for select to authenticated
  using (true);

grant select on public.question to authenticated;

-- ---------------------------------------------------------------------------
-- Protected evaluation metadata (NOT exposed via data API grants)
-- ---------------------------------------------------------------------------
create table private.question_evaluation (
  question_id text primary key references public.question (id) on delete cascade,
  correct_option_ids jsonb not null default '[]'::jsonb,
  weights jsonb not null default '{}'::jsonb,
  ranking_ideal jsonb,
  scoring_rules jsonb not null default '{}'::jsonb,
  explanation text not null default '',
  updated_at timestamptz not null default now()
);

-- No grants to anon/authenticated on private.question_evaluation.
-- Only SECURITY DEFINER functions (and amplify_admin) may read it.

-- ---------------------------------------------------------------------------
-- Assessment attempts (owner-scoped)
-- ---------------------------------------------------------------------------
create table public.assessment_attempt (
  id bigint generated always as identity primary key,
  owner_id text not null default auth.uid()
    references auth."user" (id) on delete cascade,
  mode text not null check (mode in ('quick', 'comprehensive', 'custom')),
  target_level text not null check (target_level in ('mid', 'senior', 'staff')),
  status text not null default 'in_progress'
    check (status in ('in_progress', 'completed', 'abandoned')),
  config jsonb not null default '{}'::jsonb,
  state jsonb not null default '{}'::jsonb,
  summary jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

create index assessment_attempt_owner_idx
  on public.assessment_attempt (owner_id, started_at desc);
create index assessment_attempt_owner_status_idx
  on public.assessment_attempt (owner_id, status);

alter table public.assessment_attempt enable row level security;

create policy "assessment_attempt_select_own"
  on public.assessment_attempt for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "assessment_attempt_insert_own"
  on public.assessment_attempt for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "assessment_attempt_update_own"
  on public.assessment_attempt for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- No delete policy: clients cannot delete attempts (history retained).

grant select, insert, update on public.assessment_attempt to authenticated;
grant usage, select on sequence public.assessment_attempt_id_seq to authenticated;

-- ---------------------------------------------------------------------------
-- Attempt answers (owner-scoped; store response only — scoring in Stage 3)
-- ---------------------------------------------------------------------------
create table public.attempt_answer (
  id bigint generated always as identity primary key,
  attempt_id bigint not null
    references public.assessment_attempt (id) on delete cascade,
  owner_id text not null default auth.uid()
    references auth."user" (id) on delete cascade,
  question_id text not null references public.question (id),
  response jsonb not null,
  -- Safe client-visible scoring fields only (never correct_option_ids).
  result jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);

create index attempt_answer_attempt_idx on public.attempt_answer (attempt_id);
create index attempt_answer_owner_idx on public.attempt_answer (owner_id);

alter table public.attempt_answer enable row level security;

create policy "attempt_answer_select_own"
  on public.attempt_answer for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "attempt_answer_insert_own"
  on public.attempt_answer for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and exists (
      select 1
      from public.assessment_attempt a
      where a.id = attempt_id
        and a.owner_id = (select auth.uid())
        and a.status = 'in_progress'
    )
  );

create policy "attempt_answer_update_own"
  on public.attempt_answer for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check (
    (select auth.uid()) = owner_id
    and exists (
      select 1
      from public.assessment_attempt a
      where a.id = attempt_id
        and a.owner_id = (select auth.uid())
        and a.status = 'in_progress'
    )
  );

grant select, insert, update on public.attempt_answer to authenticated;
grant usage, select on sequence public.attempt_answer_id_seq to authenticated;
