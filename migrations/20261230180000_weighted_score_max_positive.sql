-- Weighted trade-off / consequence: divide by max positive weight so the
-- intended best single-select option can score 1.0 (and pass >= 0.7).
-- Mirrors backend/assessment/engine/evaluation.ts evaluateWeighted.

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
    select coalesce(max((value)::text::double precision) filter (where (value)::text::double precision > 0), 0)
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
