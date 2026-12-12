-- assessment attempt rpcs
-- Server-side create / get / resume / list / save-state. Never return evaluation keys.

-- Create a new in-progress attempt for the signed-in user.
create or replace function public.create_assessment_attempt(
  p_mode text,
  p_target_level text,
  p_config jsonb default '{}'::jsonb
)
returns public.assessment_attempt
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_row public.assessment_attempt;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if p_mode is null or p_mode not in ('quick', 'comprehensive', 'custom') then
    raise exception 'invalid mode' using errcode = '22023';
  end if;

  if p_target_level is null or p_target_level not in ('mid', 'senior', 'staff') then
    raise exception 'invalid target_level' using errcode = '22023';
  end if;

  insert into public.assessment_attempt as a (
    owner_id,
    mode,
    target_level,
    status,
    config,
    state
  )
  values (
    v_uid,
    p_mode,
    p_target_level,
    'in_progress',
    coalesce(p_config, '{}'::jsonb),
    jsonb_build_object(
      'version', 1,
      'answeredQuestionIds', '[]'::jsonb,
      'progression', '{}'::jsonb
    )
  )
  returning * into v_row;

  return v_row;
end;
$$;

grant execute on function public.create_assessment_attempt(text, text, jsonb) to authenticated;

-- List the caller's attempts (newest first). Relies on RLS via security invoker.
create or replace function public.list_assessment_attempts()
returns setof public.assessment_attempt
language sql
stable
security invoker
set search_path = ''
as $$
  select *
  from public.assessment_attempt
  where owner_id = (select auth.uid())
  order by started_at desc;
$$;

grant execute on function public.list_assessment_attempts() to authenticated;

-- Get one of the caller's attempts. Returns null when missing / not owned.
create or replace function public.get_assessment_attempt(p_attempt_id bigint)
returns public.assessment_attempt
language sql
stable
security invoker
set search_path = ''
as $$
  select *
  from public.assessment_attempt
  where id = p_attempt_id
    and owner_id = (select auth.uid())
  limit 1;
$$;

grant execute on function public.get_assessment_attempt(bigint) to authenticated;

-- Resume = get in_progress attempt only (null if completed/abandoned/foreign).
create or replace function public.resume_assessment_attempt(p_attempt_id bigint)
returns public.assessment_attempt
language sql
stable
security invoker
set search_path = ''
as $$
  select *
  from public.assessment_attempt
  where id = p_attempt_id
    and owner_id = (select auth.uid())
    and status = 'in_progress'
  limit 1;
$$;

grant execute on function public.resume_assessment_attempt(bigint) to authenticated;

-- Persist progression state blob (Stage 3 engine writes richer state).
create or replace function public.save_assessment_state(
  p_attempt_id bigint,
  p_state jsonb
)
returns public.assessment_attempt
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_row public.assessment_attempt;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if p_state is null or jsonb_typeof(p_state) <> 'object' then
    raise exception 'state must be a JSON object' using errcode = '22023';
  end if;

  update public.assessment_attempt as a
  set
    state = p_state,
    updated_at = now()
  where a.id = p_attempt_id
    and a.owner_id = v_uid
    and a.status = 'in_progress'
  returning * into v_row;

  if v_row.id is null then
    raise exception 'attempt not found or not resumable' using errcode = 'P0002';
  end if;

  return v_row;
end;
$$;

grant execute on function public.save_assessment_state(bigint, jsonb) to authenticated;

-- Record an answer response without exposing evaluation metadata.
-- Stage 3 will replace result derivation with the adaptive engine.
create or replace function public.record_attempt_answer(
  p_attempt_id bigint,
  p_question_id text,
  p_response jsonb
)
returns public.attempt_answer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_attempt public.assessment_attempt;
  v_row public.attempt_answer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if p_response is null or jsonb_typeof(p_response) <> 'object' then
    raise exception 'response must be a JSON object' using errcode = '22023';
  end if;

  select * into v_attempt
  from public.assessment_attempt a
  where a.id = p_attempt_id
    and a.owner_id = v_uid
    and a.status = 'in_progress';

  if v_attempt.id is null then
    raise exception 'attempt not found or not resumable' using errcode = 'P0002';
  end if;

  if not exists (
    select 1 from public.question q where q.id = p_question_id
  ) then
    raise exception 'unknown question' using errcode = '22023';
  end if;

  -- Ensure evaluation rows stay unreachable even inside this function's return path.
  -- We intentionally do not select from private.question_evaluation here in Stage 2.

  insert into public.attempt_answer as ans (
    attempt_id,
    owner_id,
    question_id,
    response,
    result
  )
  values (
    p_attempt_id,
    v_uid,
    p_question_id,
    p_response,
    jsonb_build_object('status', 'recorded', 'engineVersion', '0.0.0-scaffold')
  )
  on conflict (attempt_id, question_id) do update
    set
      response = excluded.response,
      result = excluded.result,
      updated_at = now()
  returning * into v_row;

  return v_row;
end;
$$;

grant execute on function public.record_attempt_answer(bigint, text, jsonb) to authenticated;

-- Public curriculum read helper (groups + subconcepts).
create or replace function public.list_concepts()
returns setof public.concept
language sql
stable
security invoker
set search_path = ''
as $$
  select * from public.concept order by sort_order, id;
$$;

grant execute on function public.list_concepts() to authenticated;
