-- engine evaluation rpc
-- Server-side scoring reads private.question_evaluation; never returns answer keys.

create or replace function private.clamp01(n double precision)
returns double precision
language sql
immutable
set search_path = ''
as $$
  select greatest(0::double precision, least(1::double precision, coalesce(n, 0)));
$$;

-- Score a response against protected evaluation metadata.
create or replace function private.score_response(
  p_type text,
  p_option_ids jsonb,
  p_eval private.question_evaluation,
  p_response jsonb
)
returns double precision
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_score double precision := 0;
  v_selected text;
  v_ids text[];
  v_correct text[];
  v_correct_selected int := 0;
  v_incorrect_selected int := 0;
  v_id text;
  v_recall double precision;
  v_penalty double precision;
  v_option_count int;
  v_earned double precision := 0;
  v_denom double precision := 0;
  v_w double precision;
  v_ideal text[];
  v_ranking text[];
  v_n int;
  v_distance double precision := 0;
  v_max_distance double precision;
  v_pos int;
  i int;
begin
  if p_type in ('single', 'incorrect_assumption') then
    v_selected := p_response ->> 'selectedId';
    if v_selected is null then
      return 0;
    end if;
    select coalesce(array_agg(x), '{}') into v_correct
    from jsonb_array_elements_text(p_eval.correct_option_ids) as t(x);
    if v_selected = any (v_correct) then
      return 1;
    end if;
    return 0;
  end if;

  if p_type = 'multi_select' then
    select coalesce(array_agg(x), '{}') into v_ids
    from jsonb_array_elements_text(coalesce(p_response -> 'selectedIds', '[]'::jsonb)) as t(x);
    select coalesce(array_agg(x), '{}') into v_correct
    from jsonb_array_elements_text(p_eval.correct_option_ids) as t(x);
    if coalesce(array_length(v_correct, 1), 0) = 0 then
      return 0;
    end if;
    foreach v_id in array v_ids loop
      if v_id = any (v_correct) then
        v_correct_selected := v_correct_selected + 1;
      else
        v_incorrect_selected := v_incorrect_selected + 1;
      end if;
    end loop;
    v_option_count := greatest(coalesce(jsonb_array_length(p_option_ids), 0), 1);
    v_recall := v_correct_selected::double precision / array_length(v_correct, 1)::double precision;
    v_penalty := v_incorrect_selected::double precision / v_option_count::double precision;
    return private.clamp01(v_recall * (1 - v_penalty));
  end if;

  if p_type in ('trade_off', 'consequence') then
    select coalesce(array_agg(x), '{}') into v_ids
    from jsonb_array_elements_text(
      case
        when jsonb_typeof(p_response -> 'selectedIds') = 'array' then p_response -> 'selectedIds'
        when p_response ? 'selectedId' then jsonb_build_array(p_response ->> 'selectedId')
        else '[]'::jsonb
      end
    ) as t(x);
    if coalesce(array_length(v_ids, 1), 0) = 0 then
      return 0;
    end if;
    select coalesce(sum((value)::text::double precision) filter (where (value)::text::double precision > 0), 0)
      into v_denom
    from jsonb_each(p_eval.weights);
    if v_denom <= 0 then
      select coalesce(sum(abs((value)::text::double precision)), 1) into v_denom
      from jsonb_each(p_eval.weights);
    end if;
    foreach v_id in array v_ids loop
      v_w := coalesce((p_eval.weights ->> v_id)::double precision, 0);
      v_earned := v_earned + v_w;
    end loop;
    return private.clamp01(v_earned / greatest(v_denom, 1));
  end if;

  if p_type = 'ranking' then
    if p_eval.ranking_ideal is null or jsonb_typeof(p_eval.ranking_ideal) <> 'array' then
      return 0;
    end if;
    select coalesce(array_agg(x), '{}') into v_ideal
    from jsonb_array_elements_text(p_eval.ranking_ideal) as t(x);
    select coalesce(array_agg(x), '{}') into v_ranking
    from jsonb_array_elements_text(coalesce(p_response -> 'ranking', '[]'::jsonb)) as t(x);
    v_n := coalesce(array_length(v_ideal, 1), 0);
    if v_n = 0 or coalesce(array_length(v_ranking, 1), 0) <> v_n then
      return 0;
    end if;
    for i in 1..v_n loop
      v_pos := array_position(v_ideal, v_ranking[i]);
      if v_pos is null then
        return 0;
      end if;
      v_distance := v_distance + abs(i - v_pos);
    end loop;
    if v_n % 2 = 0 then
      v_max_distance := (v_n * v_n)::double precision / 2;
    else
      v_max_distance := (v_n * v_n - 1)::double precision / 2;
    end if;
    if v_max_distance = 0 then
      return 1;
    end if;
    return private.clamp01(1 - v_distance / v_max_distance);
  end if;

  return 0;
end;
$$;

-- Replace Stage-2 stub with authoritative scoring (safe result only).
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
  v_question public.question;
  v_eval private.question_evaluation;
  v_score double precision;
  v_passed boolean;
  v_threshold double precision := 0.7;
  v_row public.attempt_answer;
  v_safe jsonb;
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

  select * into v_question from public.question q where q.id = p_question_id;
  if v_question.id is null then
    raise exception 'unknown question' using errcode = '22023';
  end if;

  select * into v_eval
  from private.question_evaluation e
  where e.question_id = p_question_id;

  if v_eval.question_id is null then
    -- No evaluation row yet (bank incomplete) — record without scoring keys.
    v_safe := jsonb_build_object(
      'status', 'recorded_unscored',
      'questionId', p_question_id,
      'engineVersion', '0.1.0-stage3'
    );
  else
    if (v_eval.scoring_rules ? 'passThreshold')
       and jsonb_typeof(v_eval.scoring_rules -> 'passThreshold') = 'number' then
      v_threshold := (v_eval.scoring_rules ->> 'passThreshold')::double precision;
    end if;

    v_score := private.score_response(v_question.type, v_question.options, v_eval, p_response);
    v_passed := v_score >= v_threshold;
    -- Intentionally omit explanation / correct_option_ids / weights / ranking_ideal.
    v_safe := jsonb_build_object(
      'status', 'scored',
      'questionId', p_question_id,
      'type', v_question.type,
      'level', v_question.level,
      'score', v_score,
      'passed', v_passed,
      'engineVersion', '0.1.0-stage3'
    );
  end if;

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
    v_safe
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

-- Complete attempt: attach derived summary JSON (no evaluation keys) and mark completed.
create or replace function public.complete_assessment_attempt(
  p_attempt_id bigint,
  p_state jsonb,
  p_summary jsonb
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

  if p_summary is null or jsonb_typeof(p_summary) <> 'object' then
    raise exception 'summary must be a JSON object' using errcode = '22023';
  end if;

  -- Reject payloads that appear to leak evaluation keys.
  if p_summary::text ~* 'correct_option_ids|ranking_ideal|scoring_rules|"weights"' then
    raise exception 'summary must not include evaluation keys' using errcode = '22023';
  end if;

  update public.assessment_attempt as a
  set
    state = p_state,
    summary = p_summary,
    status = 'completed',
    completed_at = now(),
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

grant execute on function public.complete_assessment_attempt(bigint, jsonb, jsonb) to authenticated;
