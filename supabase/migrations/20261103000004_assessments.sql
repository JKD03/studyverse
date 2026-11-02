-- Question bank + assessments.
--
-- The existing quiz_questions / quiz_answer_keys tables become the question bank: questions gain
-- formats, difficulty and metadata; answer keys gain structured answers, per-option explanations,
-- model answers and rubrics. Keys stay unreadable by clients and are only returned for an
-- assessment after it has been submitted.
--
-- Assessments are server-owned attempts: the server picks the questions (reproducibly from a seed),
-- sets the deadline, autosaves answers, scores on submit (idempotently) and awards XP with dedupe keys.

-- ---------------------------------------------------------------------------
-- Question bank
-- ---------------------------------------------------------------------------
alter table public.quiz_questions
  add column qtype text not null default 'single' check (qtype in ('single', 'multi', 'numeric', 'text', 'order', 'open')),
  add column difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  add column context text,
  add column concepts text[] not null default '{}',
  add column hints jsonb not null default '[]' check (jsonb_typeof(hints) = 'array'),
  add column minutes numeric(4, 1) not null default 1 check (minutes > 0 and minutes <= 60),
  add column related_topics text[] not null default '{}',
  add column source text;
create index quiz_questions_type on public.quiz_questions (topic_id, qtype, difficulty);

alter table public.quiz_answer_keys
  alter column correct_index drop not null,
  -- {"index":n} | {"indices":[..]} | {"value":x,"tolerance":t} | {"accept":[..]} | {"order":[..]} | {} for open answers
  add column answer jsonb,
  add column option_notes jsonb not null default '[]' check (jsonb_typeof(option_notes) = 'array'),
  add column model_answer text,
  add column rubric jsonb not null default '[]' check (jsonb_typeof(rubric) = 'array');
update public.quiz_answer_keys set answer = jsonb_build_object('index', correct_index) where answer is null;

-- ---------------------------------------------------------------------------
-- Attempts
-- ---------------------------------------------------------------------------
create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  mode text not null check (mode in ('quick', 'topic', 'timed', 'mastery', 'track', 'mixed', 'revision')),
  topic_id text references public.topics (id) on delete cascade,
  track_id text references public.tracks (id) on delete cascade,
  question_ids text[] not null check (cardinality(question_ids) between 1 and 60),
  seed int not null,
  est_minutes int not null,
  time_limit_seconds int check (time_limit_seconds is null or time_limit_seconds between 60 and 14400),
  started_at timestamptz not null default now(),
  expires_at timestamptz,
  status text not null default 'active' check (status in ('active', 'submitted')),
  -- { "<questionId>": { "v": <answer>, "at": <timestamptz>, "changes": n, "seconds": n } }
  answers jsonb not null default '{}'::jsonb,
  flags text[] not null default '{}',
  submitted_at timestamptz,
  reviewed_at timestamptz,
  correct int,
  graded int,
  score_pct int check (score_pct between 0 and 100),
  result jsonb,
  xp_awarded int not null default 0
);
create index assessments_user on public.assessments (user_id, status, started_at desc);

create table public.question_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  question_id text not null references public.quiz_questions (id) on delete cascade,
  topic_id text not null references public.topics (id) on delete cascade,
  difficulty text not null,
  -- null for open answers, which are self-reviewed against a rubric after submission
  correct boolean,
  answered boolean not null,
  self_score int,
  seconds int,
  changes int not null default 0,
  created_at timestamptz not null default now(),
  unique (assessment_id, question_id)
);
create index question_attempts_user_topic on public.question_attempts (user_id, topic_id, created_at desc);
create index question_attempts_user_question on public.question_attempts (user_id, question_id, created_at desc);

-- Spaced repetition for individual questions (missed questions come back in the Revision Quiz).
create table public.question_reviews (
  user_id uuid not null references public.profiles (id) on delete cascade,
  question_id text not null references public.quiz_questions (id) on delete cascade,
  topic_id text not null references public.topics (id) on delete cascade,
  step int not null default 0,
  due_at timestamptz not null,
  lapses int not null default 0,
  last_correct boolean,
  updated_at timestamptz not null default now(),
  primary key (user_id, question_id)
);
create index question_reviews_due on public.question_reviews (user_id, due_at);

grant select on public.assessments, public.question_attempts, public.question_reviews to authenticated;
alter table public.assessments enable row level security;
alter table public.question_attempts enable row level security;
alter table public.question_reviews enable row level security;
-- Attempts are private to their owner. All writes go through the functions below.
create policy "own assessments" on public.assessments for select to authenticated using (user_id = auth.uid());
create policy "own question attempts" on public.question_attempts for select to authenticated using (user_id = auth.uid());
create policy "own question reviews" on public.question_reviews for select to authenticated using (user_id = auth.uid());

insert into public.app_config (key, value, description) values
  ('assessments_per_day', '60', 'Abuse guard for starting assessments'),
  ('assessment_grace_seconds', '20', 'Late-save allowance after a timed assessment ends (network latency)')
on conflict (key) do nothing;

insert into public.xp_rules (event_type, points, description) values
  ('mastery_test', 30, 'Passed a topic mastery test at 80% or more (once per topic)'),
  ('track_test', 60, 'Passed a track assessment at 70% or more (once per track)'),
  ('mixed_test', 20, 'Passed a mixed interview test at 70% or more (once per week)'),
  ('question_review', 3, 'Answered a due review question correctly (once per review step)')
on conflict (event_type) do nothing;

-- ---------------------------------------------------------------------------
-- Grading helpers
-- ---------------------------------------------------------------------------
create or replace function private.norm_answer(p text)
returns text language sql immutable as $$
  select btrim(regexp_replace(lower(coalesce(p, '')), '[^a-z0-9.+*/^-]+', ' ', 'g'))
$$;

-- True/false for auto-graded formats, null for open answers. Malformed answers are simply wrong.
create or replace function private.grade_answer(p_type text, p_answer jsonb, p_key jsonb)
returns boolean language plpgsql immutable as $$
begin
  if p_type = 'open' then
    return null;
  end if;
  if p_answer is null or p_answer = 'null'::jsonb then
    return false;
  end if;
  case p_type
    when 'single' then
      return (p_answer #>> '{}')::int = (p_key ->> 'index')::int;
    when 'multi' then
      return (select coalesce(array_agg(distinct x::int order by x::int), '{}') from jsonb_array_elements_text(p_answer) x)
           = (select coalesce(array_agg(distinct x::int order by x::int), '{}') from jsonb_array_elements_text(p_key -> 'indices') x);
    when 'numeric' then
      return abs((p_answer #>> '{}')::numeric - (p_key ->> 'value')::numeric) <= coalesce((p_key ->> 'tolerance')::numeric, 0);
    when 'text' then
      return private.norm_answer(p_answer #>> '{}') <> ''
         and private.norm_answer(p_answer #>> '{}') in (select private.norm_answer(x) from jsonb_array_elements_text(p_key -> 'accept') x);
    when 'order' then
      return p_answer = p_key -> 'order';
    else
      return false;
  end case;
exception when others then
  return false;
end $$;

-- ---------------------------------------------------------------------------
-- Reading an attempt (keys only after submission)
-- ---------------------------------------------------------------------------
create or replace function private.assessment_payload(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a public.assessments;
  v_submitted boolean;
begin
  select * into a from public.assessments where id = p_id;
  v_submitted := a.status = 'submitted';
  return jsonb_build_object(
    'id', a.id, 'mode', a.mode, 'topicId', a.topic_id, 'trackId', a.track_id, 'status', a.status,
    'seed', a.seed, 'estMinutes', a.est_minutes, 'timeLimitSeconds', a.time_limit_seconds,
    'startedAt', a.started_at, 'expiresAt', a.expires_at, 'serverNow', now(), 'submittedAt', a.submitted_at,
    'answers', a.answers, 'flags', to_jsonb(a.flags),
    'scorePct', a.score_pct, 'correct', a.correct, 'graded', a.graded, 'xpAwarded', a.xp_awarded, 'result', a.result,
    'questions', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', q.id, 'topicId', q.topic_id, 'topicTitle', t.title, 'type', q.qtype, 'difficulty', q.difficulty,
        'prompt', q.prompt, 'context', q.context, 'options', q.options, 'minutes', q.minutes, 'concepts', to_jsonb(q.concepts),
        -- Hints help in quick practice; in graded modes they appear with the review.
        'hints', case when a.mode = 'quick' or v_submitted then q.hints else '[]'::jsonb end,
        'key', case when v_submitted then jsonb_build_object(
          'answer', coalesce(k.answer, jsonb_build_object('index', k.correct_index)), 'explanation', k.explanation, 'optionNotes', k.option_notes,
          'modelAnswer', k.model_answer, 'rubric', k.rubric) end,
        'outcome', case when v_submitted then (
          select jsonb_build_object('correct', qa.correct, 'answered', qa.answered, 'selfScore', qa.self_score)
          from public.question_attempts qa where qa.assessment_id = a.id and qa.question_id = q.id) end
      ) order by ord.n), '[]'::jsonb)
      from unnest(a.question_ids) with ordinality as ord(qid, n)
      join public.quiz_questions q on q.id = ord.qid
      join public.topics t on t.id = q.topic_id
      left join public.quiz_answer_keys k on k.question_id = q.id
    ));
end $$;

-- ---------------------------------------------------------------------------
-- Scoring (shared by submit and by expiry)
-- ---------------------------------------------------------------------------
create or replace function private.finalize_assessment(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a public.assessments;
  q record;
  v_ans jsonb;
  v_ok boolean;
  v_correct int := 0;
  v_graded int := 0;
  v_pct int;
  v_pass int := 70;
  v_xp int := 0;
  v_by_topic jsonb := '{}'::jsonb;
  v_by_diff jsonb := '{}'::jsonb;
  v_due_correct text[] := '{}';
  v_prev_best int;
  v_state public.learning_state;
  rv public.question_reviews;
  rev public.revision_queue;
  v_next int;
  v_topic_scored boolean;
begin
  select * into a from public.assessments where id = p_id for update;
  if a.status = 'submitted' then
    return null;
  end if;

  for q in
    select qq.id, qq.topic_id, qq.qtype, qq.difficulty,
           coalesce(k.answer, jsonb_build_object('index', k.correct_index)) key, ord.n
    from unnest(a.question_ids) with ordinality as ord(qid, n)
    join public.quiz_questions qq on qq.id = ord.qid
    left join public.quiz_answer_keys k on k.question_id = qq.id
    order by ord.n
  loop
    v_ans := a.answers -> q.id -> 'v';
    v_ok := case when q.qtype = 'open' then null else coalesce(private.grade_answer(q.qtype, v_ans, q.key), false) end;
    insert into public.question_attempts (user_id, assessment_id, question_id, topic_id, difficulty, correct, answered, seconds, changes)
    values (a.user_id, a.id, q.id, q.topic_id, q.difficulty, v_ok,
            v_ans is not null and v_ans <> 'null'::jsonb and v_ans <> '""'::jsonb and v_ans <> '[]'::jsonb,
            nullif((a.answers -> q.id ->> 'seconds'), '')::int, coalesce((a.answers -> q.id ->> 'changes')::int, 0))
    on conflict (assessment_id, question_id) do nothing;

    if v_ok is not null then
      v_graded := v_graded + 1;
      v_correct := v_correct + v_ok::int;
      v_by_topic := jsonb_set(v_by_topic, array[q.topic_id], jsonb_build_object(
        'correct', coalesce((v_by_topic -> q.topic_id ->> 'correct')::int, 0) + v_ok::int,
        'graded', coalesce((v_by_topic -> q.topic_id ->> 'graded')::int, 0) + 1));
      v_by_diff := jsonb_set(v_by_diff, array[q.difficulty], jsonb_build_object(
        'correct', coalesce((v_by_diff -> q.difficulty ->> 'correct')::int, 0) + v_ok::int,
        'graded', coalesce((v_by_diff -> q.difficulty ->> 'graded')::int, 0) + 1));

      -- Per-question spaced repetition. A correct answer only advances a review that was due,
      -- so retaking the same quiz repeatedly can't fast-forward the schedule.
      select * into rv from public.question_reviews where user_id = a.user_id and question_id = q.id for update;
      if not v_ok then
        insert into public.question_reviews (user_id, question_id, topic_id, step, due_at, lapses, last_correct)
        values (a.user_id, q.id, q.topic_id, 0, now() + make_interval(days => private.srs_interval(0)), 1, false)
        on conflict (user_id, question_id) do update set step = 0, due_at = excluded.due_at,
          lapses = public.question_reviews.lapses + 1, last_correct = false, updated_at = now();
      elsif rv.user_id is not null and rv.due_at <= now() then
        v_due_correct := v_due_correct || (q.id || ':' || rv.step);
        v_next := rv.step + 1;
        if v_next >= private.srs_steps() then
          delete from public.question_reviews where user_id = a.user_id and question_id = q.id;
        else
          update public.question_reviews set step = v_next, last_correct = true, updated_at = now(),
            due_at = now() + make_interval(days => private.srs_interval(v_next))
          where user_id = a.user_id and question_id = q.id;
        end if;
      elsif rv.user_id is not null then
        update public.question_reviews set last_correct = true, updated_at = now() where user_id = a.user_id and question_id = q.id;
      end if;
    end if;
  end loop;

  v_pct := case when v_graded > 0 then round(v_correct * 100.0 / v_graded) end;

  -- Topic-scoped tests count towards the topic's assessment score (quick quizzes are practice only).
  v_topic_scored := a.topic_id is not null and a.mode in ('topic', 'timed', 'mastery') and v_graded >= least(5, cardinality(a.question_ids));
  if v_topic_scored then
    select coalesce((completion_requirements ->> 'quizPct')::int, 70) into v_pass from public.topics where id = a.topic_id;
    insert into public.quiz_attempts (user_id, topic_id, correct, total, score_pct, answers, duration_seconds)
    values (a.user_id, a.topic_id, v_correct, v_graded, v_pct,
      (select coalesce(jsonb_agg(jsonb_build_object('questionId', qa.question_id, 'correct', coalesce(qa.correct, false))), '[]'::jsonb)
       from public.question_attempts qa where qa.assessment_id = a.id and qa.correct is not null),
      extract(epoch from now() - a.started_at)::int);
    insert into public.topic_progress (user_id, topic_id) values (a.user_id, a.topic_id) on conflict do nothing;
    select quiz_best_pct into v_prev_best from public.topic_progress where user_id = a.user_id and topic_id = a.topic_id;
    update public.topic_progress set
      quiz_best_pct = greatest(coalesce(quiz_best_pct, 0), v_pct),
      quiz_passed_at = case when v_pct >= v_pass then coalesce(quiz_passed_at, now()) else quiz_passed_at end
    where user_id = a.user_id and topic_id = a.topic_id;

    if v_pct >= v_pass then
      v_xp := v_xp + private.award_xp(a.user_id, 'quiz_pass', 'quiz_pass:' || a.topic_id, a.topic_id);
    end if;
    if v_pct = 100 then
      v_xp := v_xp + private.award_xp(a.user_id, 'quiz_perfect', 'quiz_perfect:' || a.topic_id, a.topic_id);
    end if;
    if v_prev_best is not null and v_pct >= v_prev_best + 20 then
      v_xp := v_xp + private.award_xp(a.user_id, 'personal_best', 'pb_quiz:' || a.topic_id || ':' || (v_pct / 10), a.topic_id);
    end if;
    if a.mode = 'mastery' and v_pct >= 80 and v_graded >= 8 then
      v_xp := v_xp + private.award_xp(a.user_id, 'mastery_test', 'mastery_test:' || a.topic_id, a.topic_id);
    end if;

    -- A due topic review is answered by a passing topic test.
    select * into rev from public.revision_queue
      where user_id = a.user_id and topic_id = a.topic_id and status = 'pending' and due_at <= now() for update;
    if rev.id is not null then
      update public.revision_queue set status = 'done', completed_at = now(),
        outcome = case when v_pct >= v_pass then 'success' else 'fail' end where id = rev.id;
      if v_pct >= v_pass then
        v_xp := v_xp + private.award_xp(a.user_id, 'revision_success', 'revision:' || rev.id, a.topic_id);
        if rev.step + 1 < private.srs_steps() then
          insert into public.revision_queue (user_id, topic_id, due_at, interval_days, step, reason)
          values (a.user_id, a.topic_id, now() + make_interval(days => private.srs_interval(rev.step + 1)),
                  private.srs_interval(rev.step + 1), rev.step + 1, 'topic_review');
        end if;
      else
        insert into public.revision_queue (user_id, topic_id, due_at, interval_days, step, reason)
        values (a.user_id, a.topic_id, now() + make_interval(days => private.srs_interval(0)), private.srs_interval(0), 0, 'topic_review');
      end if;
    end if;
    v_state := private.recompute_topic(a.user_id, a.topic_id);
  elsif a.mode = 'track' and v_pct >= 70 and v_graded >= 10 then
    v_xp := v_xp + private.award_xp(a.user_id, 'track_test', 'track_test:' || a.track_id, null);
  elsif a.mode = 'mixed' and v_pct >= 70 and v_graded >= 10 then
    v_xp := v_xp + private.award_xp(a.user_id, 'mixed_test', 'mixed_test:' || to_char(now(), 'IYYY-IW'), null);
  end if;

  -- Due reviews answered correctly earn a little, once per review step (in any mode).
  if cardinality(v_due_correct) > 0 then
    select v_xp + coalesce(sum(private.award_xp(a.user_id, 'question_review', 'qrev:' || k, null)), 0)
      into v_xp from unnest(v_due_correct) k;
  end if;

  update public.assessments set
    status = 'submitted', submitted_at = now(), correct = v_correct, graded = v_graded, score_pct = v_pct, xp_awarded = v_xp,
    result = jsonb_build_object('byTopic', v_by_topic, 'byDifficulty', v_by_diff, 'passPct', v_pass,
      'passed', v_pct is not null and v_pct >= v_pass, 'topicScored', v_topic_scored, 'state', v_state,
      'reviewsAdvanced', cardinality(v_due_correct),
      'newAchievements', to_jsonb(private.check_achievements(a.user_id)))
  where id = a.id;
  return jsonb_build_object('xpAwarded', v_xp);
end $$;

-- An expired timed attempt is scored as-is the next time anyone looks at it.
create or replace function private.expire_if_needed(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.assessments where id = p_id and status = 'active' and expires_at is not null
             and now() > expires_at + make_interval(secs => private.cfg_int('assessment_grace_seconds', 20))) then
    perform private.finalize_assessment(p_id);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Public API
-- ---------------------------------------------------------------------------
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
    when 'topic' then least(greatest(coalesce(p_count, 12), 10), 15)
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
        where case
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

create or replace function public.get_assessment(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
begin
  if not exists (select 1 from public.assessments where id = p_id and user_id = v_uid) then
    raise exception 'not_found';
  end if;
  perform private.expire_if_needed(p_id);
  update public.assessments set reviewed_at = now() where id = p_id and status = 'submitted' and reviewed_at is null;
  return private.assessment_payload(p_id);
end $$;

-- Autosave one answer (and optionally a review flag). Rejected once submitted or past the deadline.
create or replace function public.save_answer(p_id uuid, p_question text, p_answer jsonb, p_flag boolean default null, p_seconds int default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  a public.assessments;
  v_prev jsonb;
begin
  select * into a from public.assessments where id = p_id and user_id = v_uid for update;
  if not found then
    raise exception 'not_found';
  end if;
  if a.status <> 'active' then
    raise exception 'already_submitted';
  end if;
  if a.expires_at is not null and now() > a.expires_at + make_interval(secs => private.cfg_int('assessment_grace_seconds', 20)) then
    raise exception 'time_up';
  end if;
  if not (p_question = any (a.question_ids)) then
    raise exception 'invalid_question';
  end if;
  if p_answer is not null and length(p_answer::text) > 8000 then
    raise exception 'answer_too_long';
  end if;

  v_prev := a.answers -> p_question;
  if p_answer is not null then
    update public.assessments set answers = jsonb_set(answers, array[p_question], jsonb_build_object(
      'v', p_answer, 'at', now(),
      'changes', coalesce((v_prev ->> 'changes')::int, 0) + case when v_prev is null or v_prev -> 'v' = p_answer then 0 else 1 end,
      'seconds', least(greatest(coalesce(p_seconds, (v_prev ->> 'seconds')::int, 0), 0), 7200)))
    where id = p_id;
  end if;
  if p_flag is not null then
    update public.assessments set flags = case
      when p_flag then (select array_agg(distinct f) from unnest(flags || p_question) f)
      else array_remove(flags, p_question) end
    where id = p_id;
  end if;
  return jsonb_build_object('savedAt', now(), 'expiresAt', a.expires_at);
end $$;

-- Idempotent: submitting twice returns the stored result and awards nothing new.
create or replace function public.submit_assessment(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_status text;
  v_out jsonb;
begin
  select status into v_status from public.assessments where id = p_id and user_id = v_uid for update;
  if not found then
    raise exception 'not_found';
  end if;
  if v_status = 'submitted' then
    return private.assessment_payload(p_id) || jsonb_build_object('alreadySubmitted', true, 'xpAwarded', 0);
  end if;
  v_out := private.finalize_assessment(p_id);
  return private.assessment_payload(p_id) || jsonb_build_object('alreadySubmitted', false);
end $$;

-- After submission, learners score their open answers against the rubric (no XP: self-assessed).
create or replace function public.rate_open_answer(p_id uuid, p_question text, p_score int)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_max int;
begin
  select jsonb_array_length(k.rubric) into v_max
  from public.question_attempts qa join public.quiz_answer_keys k on k.question_id = qa.question_id
  where qa.assessment_id = p_id and qa.question_id = p_question and qa.user_id = v_uid and qa.correct is null;
  if v_max is null then
    raise exception 'not_found';
  end if;
  if p_score is null or p_score < 0 or p_score > greatest(v_max, 1) then
    raise exception 'invalid_score';
  end if;
  update public.question_attempts set self_score = p_score
  where assessment_id = p_id and question_id = p_question and user_id = v_uid;
  -- A weak self-review schedules the question for revision.
  if p_score * 2 < greatest(v_max, 1) then
    insert into public.question_reviews (user_id, question_id, topic_id, step, due_at, lapses, last_correct)
    select v_uid, p_question, topic_id, 0, now() + make_interval(days => private.srs_interval(0)), 1, false
    from public.quiz_questions where id = p_question
    on conflict (user_id, question_id) do update set step = 0, due_at = excluded.due_at, updated_at = now();
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Legacy topic quiz: only single-choice questions, so mixed-format topics keep working.
-- ---------------------------------------------------------------------------
create or replace function public.submit_quiz(p_topic text, p_answers int[], p_duration_seconds int default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_total int;
  v_correct int := 0;
  v_pct int;
  v_pass int;
  v_prev_best int;
  v_results jsonb := '[]'::jsonb;
  v_xp int := 0;
  v_state public.learning_state;
  q record;
  i int := 0;
  rev public.revision_queue;
  v_next_step int;
begin
  if not exists (select 1 from public.topics where id = p_topic) then
    raise exception 'invalid_topic';
  end if;
  select count(*) into v_total from public.quiz_questions where topic_id = p_topic and qtype = 'single';
  if v_total = 0 then
    raise exception 'no_quiz';
  end if;
  if p_answers is null or coalesce(array_length(p_answers, 1), 0) <> v_total then
    raise exception 'invalid_answers';
  end if;
  if (select count(*) from public.quiz_attempts where user_id = v_uid and topic_id = p_topic
      and created_at > now() - interval '1 day') >= private.cfg_int('quizzes_per_topic_per_day', 20) then
    raise exception 'rate_limited';
  end if;

  for q in
    select qq.id, coalesce(k.correct_index, (k.answer ->> 'index')::int) correct_index, k.explanation
    from public.quiz_questions qq join public.quiz_answer_keys k on k.question_id = qq.id
    where qq.topic_id = p_topic and qq.qtype = 'single' order by qq.sort_order, qq.id
  loop
    i := i + 1;
    if p_answers[i] = q.correct_index then
      v_correct := v_correct + 1;
    end if;
    v_results := v_results || jsonb_build_object('questionId', q.id, 'chosen', p_answers[i],
      'correctIndex', q.correct_index, 'correct', p_answers[i] = q.correct_index, 'explanation', q.explanation);
  end loop;
  v_pct := round(v_correct * 100.0 / v_total);
  select coalesce((completion_requirements ->> 'quizPct')::int, 70) into v_pass from public.topics where id = p_topic;

  insert into public.quiz_attempts (user_id, topic_id, correct, total, score_pct, answers, duration_seconds)
  values (v_uid, p_topic, v_correct, v_total, v_pct,
    (select coalesce(jsonb_agg(jsonb_build_object('questionId', r ->> 'questionId', 'chosen', (r ->> 'chosen')::int,
       'correct', coalesce((r ->> 'correct')::boolean, false))), '[]'::jsonb) from jsonb_array_elements(v_results) r),
    p_duration_seconds);

  insert into public.topic_progress (user_id, topic_id) values (v_uid, p_topic) on conflict do nothing;
  select quiz_best_pct into v_prev_best from public.topic_progress where user_id = v_uid and topic_id = p_topic;
  update public.topic_progress set
    quiz_best_pct = greatest(coalesce(quiz_best_pct, 0), v_pct),
    quiz_passed_at = case when v_pct >= v_pass then coalesce(quiz_passed_at, now()) else quiz_passed_at end
  where user_id = v_uid and topic_id = p_topic;

  if v_pct >= v_pass then
    v_xp := v_xp + private.award_xp(v_uid, 'quiz_pass', 'quiz_pass:' || p_topic, p_topic);
  end if;
  if v_pct = 100 then
    v_xp := v_xp + private.award_xp(v_uid, 'quiz_perfect', 'quiz_perfect:' || p_topic, p_topic);
  end if;
  if v_prev_best is not null and v_pct >= v_prev_best + 20 then
    v_xp := v_xp + private.award_xp(v_uid, 'personal_best', 'pb_quiz:' || p_topic || ':' || (v_pct / 10), p_topic);
  end if;

  select * into rev from public.revision_queue
    where user_id = v_uid and topic_id = p_topic and status = 'pending' and due_at <= now() for update;
  if rev.id is not null then
    update public.revision_queue set status = 'done', completed_at = now(),
      outcome = case when v_pct >= v_pass then 'success' else 'fail' end where id = rev.id;
    if v_pct >= v_pass then
      v_xp := v_xp + private.award_xp(v_uid, 'revision_success', 'revision:' || rev.id, p_topic);
      v_next_step := rev.step + 1;
      if v_next_step < private.srs_steps() then
        insert into public.revision_queue (user_id, topic_id, due_at, interval_days, step, reason)
        values (v_uid, p_topic, now() + make_interval(days => private.srs_interval(v_next_step)),
                private.srs_interval(v_next_step), v_next_step, 'topic_review');
      end if;
    else
      insert into public.revision_queue (user_id, topic_id, due_at, interval_days, step, reason)
      values (v_uid, p_topic, now() + make_interval(days => private.srs_interval(0)), private.srs_interval(0), 0, 'topic_review');
    end if;
  end if;

  v_state := private.recompute_topic(v_uid, p_topic);
  return jsonb_build_object('scorePct', v_pct, 'correct', v_correct, 'total', v_total, 'passed', v_pct >= v_pass,
    'passPct', v_pass, 'xpAwarded', v_xp, 'state', v_state, 'results', v_results,
    'topicReview', case when rev.id is not null then jsonb_build_object('revisionId', rev.id) end,
    'newAchievements', to_jsonb(private.check_achievements(v_uid)));
end $$;

revoke execute on function public.start_assessment(text, text, text, int, int, int) from public, anon;
grant execute on function public.start_assessment(text, text, text, int, int, int) to authenticated;
revoke execute on function public.get_assessment(uuid) from public, anon;
grant execute on function public.get_assessment(uuid) to authenticated;
revoke execute on function public.save_answer(uuid, text, jsonb, boolean, int) from public, anon;
grant execute on function public.save_answer(uuid, text, jsonb, boolean, int) to authenticated;
revoke execute on function public.submit_assessment(uuid) from public, anon;
grant execute on function public.submit_assessment(uuid) to authenticated;
revoke execute on function public.rate_open_answer(uuid, text, int) from public, anon;
grant execute on function public.rate_open_answer(uuid, text, int) to authenticated;
revoke execute on function public.submit_quiz(text, int[], int) from public, anon;
grant execute on function public.submit_quiz(text, int[], int) to authenticated;
