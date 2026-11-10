-- Quick quizzes, topic tests and mastery tests draw from disjoint question pools, so the three
-- modes never repeat each other's questions. Pools are assigned per topic by the seed generator
-- (content/pools.ts): the easiest questions go to quick quizzes, the hardest to mastery tests.
-- Sizes are fixed: quick 5, topic 15, mastery 20. Timed, track and mixed tests still draw from
-- every pool. Everything else in start_assessment is unchanged from 20261109000008.

alter table public.quiz_questions
  add column if not exists pool text check (pool in ('quick', 'topic', 'mastery'));
create index if not exists quiz_questions_topic_pool on public.quiz_questions (topic_id, pool);

create or replace function public.start_assessment(
  p_mode text, p_topic text default null, p_track text default null,
  p_count int default null, p_minutes int default null, p_seed int default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_seed int := coalesce(p_seed, floor(random() * 2147483647)::int);
  v_count int;
  v_open_cap int := 0;
  v_ids text[];
  v_est numeric;
  v_limit int;
  v_existing uuid;
  v_id uuid;
begin
  if p_mode not in ('quick', 'topic', 'timed', 'mastery', 'track', 'mixed', 'revision') then
    raise exception 'invalid_mode';
  end if;
  if p_mode in ('quick', 'topic', 'mastery') and (p_topic is null or not exists (select 1 from public.topics where id = p_topic)) then
    raise exception 'invalid_topic';
  end if;
  if p_mode = 'track' and (p_track is null or not exists (select 1 from public.tracks where id = p_track)) then
    raise exception 'invalid_track';
  end if;
  if p_mode = 'timed' and p_topic is null and p_track is null then
    raise exception 'invalid_topic';
  end if;

  -- Resume rather than duplicate: an unfinished attempt with the same scope comes back.
  perform private.expire_if_needed(a.id) from public.assessments a
    where a.user_id = v_uid and a.status = 'active' and a.mode = p_mode;
  select id into v_existing from public.assessments
    where user_id = v_uid and status = 'active' and mode = p_mode
      and topic_id is not distinct from (case when p_mode in ('mixed', 'revision') then null else p_topic end)
      and track_id is not distinct from (case when p_mode in ('mixed', 'revision') or p_topic is not null then null else p_track end)
    order by started_at desc limit 1;
  if v_existing is not null then
    return private.assessment_payload(v_existing);
  end if;

  if (select count(*) from public.assessments where user_id = v_uid and started_at > now() - interval '1 day')
      >= private.cfg_int('assessments_per_day', 60) then
    raise exception 'rate_limited';
  end if;

  v_count := case p_mode
    when 'quick' then 5
    when 'topic' then 15
    when 'timed' then least(greatest(coalesce(p_count, 10), 5), 30)
    when 'mastery' then 20
    when 'track' then least(greatest(coalesce(p_count, 20), 10), 40)
    when 'mixed' then least(greatest(coalesce(p_count, 15), 10), 30)
    else least(greatest(coalesce(p_count, 10), 3), 20) end;
  v_open_cap := case p_mode when 'topic' then 1 when 'mastery' then 2 when 'track' then 2 when 'mixed' then 2 else 0 end;

  if p_mode = 'revision' then
    select array_agg(id order by ord) into v_ids from (
      select r.question_id id, row_number() over (order by r.due_at, r.lapses desc) ord
      from public.question_reviews r where r.user_id = v_uid and r.due_at <= now()
      limit v_count) s;
    if v_ids is null then
      raise exception 'nothing_due';
    end if;
  else
    -- Reproducible selection: rank by md5(seed || id); spread across topics; cap open answers;
    -- then present easy → hard.
    select array_agg(id order by diff_rank, h) into v_ids from (
      select id, h, case difficulty when 'easy' then 0 when 'medium' then 1 else 2 end diff_rank
      from (
        select q.id, q.difficulty, md5(v_seed::text || q.id) h,
               row_number() over (partition by q.topic_id order by md5(v_seed::text || q.id)) spread,
               row_number() over (partition by (q.qtype = 'open') order by md5(v_seed::text || q.id)) open_rank,
               q.qtype
        from public.quiz_questions q join public.topics t on t.id = q.topic_id
        where (p_mode not in ('quick', 'topic', 'mastery') or q.pool = p_mode or q.pool is null)
          and case
          when p_topic is not null then q.topic_id = p_topic
          when p_track is not null then t.track_id = p_track
          else true end
      ) ranked
      where qtype <> 'open' or open_rank <= v_open_cap
      order by spread, h
      limit v_count) s;
    if v_ids is null then
      raise exception 'no_quiz';
    end if;
  end if;

  select ceil(sum(minutes)) into v_est from public.quiz_questions where id = any (v_ids);
  v_limit := case when p_mode = 'timed' then coalesce(p_minutes, greatest(5, v_est::int)) * 60 end;
  if v_limit is not null and (v_limit < 60 or v_limit > 14400) then
    raise exception 'invalid_time';
  end if;

  insert into public.assessments (user_id, mode, topic_id, track_id, question_ids, seed, est_minutes, time_limit_seconds, expires_at)
  values (v_uid, p_mode,
    case when p_mode in ('mixed', 'revision') then null else p_topic end,
    case when p_mode in ('mixed', 'revision') or p_topic is not null then null else p_track end,
    v_ids, v_seed, greatest(1, v_est::int), v_limit,
    case when v_limit is not null then now() + make_interval(secs => v_limit) end)
  returning id into v_id;
  return private.assessment_payload(v_id);
end $$;

revoke execute on function public.start_assessment(text, text, text, int, int, int) from public, anon;
grant execute on function public.start_assessment(text, text, text, int, int, int) to authenticated;
