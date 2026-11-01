-- Studyverse server-side logic. Every client mutation that affects progress or
-- scoring goes through one of the public RPCs below. They derive the acting user
-- from auth.uid() (never from arguments), validate inputs, and award XP through
-- private.award_xp(), whose (user_id, dedupe_key) uniqueness makes rewards idempotent.

-- ---------------------------------------------------------------------------
-- Configuration defaults (safe to edit in the dashboard)
-- ---------------------------------------------------------------------------
insert into public.app_config (key, value, description) values
  ('srs_intervals', '[1, 3, 7, 16, 35]', 'Spaced-repetition review intervals in days, by step'),
  ('session_min_minutes', '20', 'Minimum focus-session length that earns XP'),
  ('session_daily_xp_cap', '4', 'Max focus sessions per day that earn XP'),
  ('invite_ttl_hours', '72', 'Invitation link lifetime'),
  ('attempts_per_hour_limit', '60', 'Abuse guard for attempt logging'),
  ('quizzes_per_topic_per_day', '20', 'Abuse guard for quiz submissions')
on conflict (key) do nothing;

insert into public.xp_rules (event_type, points, description) values
  ('notes_read', 5, 'Finished the reading notes for a topic (once per topic)'),
  ('solve_easy', 10, 'First independent solve of an easy problem'),
  ('solve_medium', 20, 'First independent solve of a medium problem'),
  ('solve_hard', 40, 'First independent solve of a hard problem'),
  ('assisted_easy', 4, 'First solve of an easy problem with hints or after reading a solution'),
  ('assisted_medium', 8, 'First solve of a medium problem with hints or after reading a solution'),
  ('assisted_hard', 15, 'First solve of a hard problem with hints or after reading a solution'),
  ('revision_success', 15, 'Successful, on-time spaced-repetition review'),
  ('quiz_pass', 25, 'Passed a topic assessment (once per topic)'),
  ('quiz_perfect', 10, 'Scored 100% on a topic assessment (once per topic)'),
  ('personal_best', 10, 'Beat your previous best by a clear margin'),
  ('topic_complete', 50, 'Met a topic''s completion criteria'),
  ('topic_mastered', 100, 'Met a topic''s mastery criteria'),
  ('duo_topic', 30, 'Both partners completed the same topic'),
  ('session_complete', 10, 'Base XP for a completed focus session (+5 per 25 min, max 40)'),
  ('mock_complete', 30, 'Completed a timed mock interview'),
  ('mock_review', 10, 'Reviewed your partner''s mock interview'),
  ('challenge', 0, 'Weekly challenge reward (amount set by the challenge)'),
  ('achievement', 0, 'Achievement reward (amount set by the achievement)')
on conflict (event_type) do nothing;

-- ---------------------------------------------------------------------------
-- Internal helpers (schema "private" is not exposed through the API)
-- ---------------------------------------------------------------------------
create or replace function private.uid()
returns uuid language plpgsql stable as $$
declare v uuid := auth.uid();
begin
  if v is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  return v;
end $$;

create or replace function private.cfg(p_key text)
returns jsonb language sql stable security definer set search_path = public as $$
  select value from public.app_config where key = p_key;
$$;

create or replace function private.cfg_int(p_key text, p_default int)
returns int language sql stable security definer set search_path = public as $$
  select coalesce((select (value #>> '{}')::int from public.app_config where key = p_key), p_default);
$$;

create or replace function private.srs_interval(p_step int)
returns int language sql stable security definer set search_path = public as $$
  select coalesce((private.cfg('srs_intervals') ->> least(greatest(p_step, 0),
    jsonb_array_length(coalesce(private.cfg('srs_intervals'), '[1]')) - 1))::int, 1);
$$;

create or replace function private.srs_steps()
returns int language sql stable security definer set search_path = public as $$
  select jsonb_array_length(coalesce(private.cfg('srs_intervals'), '[1,3,7,16,35]'));
$$;

-- Level n is reached at 50 * n * (n - 1) XP (100, 300, 600, 1000, ...). Mirrors src/lib/xp.ts.
create or replace function private.level_for_xp(p_xp bigint)
returns int language sql immutable as $$
  select greatest(1, floor((1 + sqrt(1 + 0.08 * greatest(p_xp, 0))) / 2)::int);
$$;

create or replace function private.total_xp(p_user uuid)
returns bigint language sql stable security definer set search_path = public as $$
  select coalesce(sum(points), 0) from public.xp_events where user_id = p_user;
$$;

create or replace function private.groupmate(p_user uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select b.user_id from public.group_members a
  join public.group_members b on a.group_id = b.group_id and b.user_id <> a.user_id and b.status = 'active'
  where a.user_id = p_user and a.status = 'active' limit 1;
$$;

create or replace function private.user_tz(p_user uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select timezone from public.profiles where id = p_user), 'UTC');
$$;

-- Insert an XP event once per (user, dedupe_key). Returns the points actually awarded.
create or replace function private.award_xp(
  p_user uuid, p_type text, p_key text,
  p_topic text default null, p_problem text default null,
  p_meta jsonb default '{}'::jsonb, p_points int default null)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_points int;
  v_enabled boolean;
  v_rows int;
begin
  select points, enabled into v_points, v_enabled from public.xp_rules where event_type = p_type;
  if not found or not v_enabled then
    return 0;
  end if;
  if p_points is not null then
    v_points := p_points;
  end if;
  if v_points <= 0 then
    return 0;
  end if;
  insert into public.xp_events (user_id, event_type, points, dedupe_key, topic_id, problem_id, metadata)
  values (p_user, p_type, v_points, p_key, p_topic, p_problem, coalesce(p_meta, '{}'::jsonb))
  on conflict (user_id, dedupe_key) do nothing;
  get diagnostics v_rows = row_count;
  return case when v_rows > 0 then v_points else 0 end;
end $$;

-- Streaks with forgiveness: one missed "rest day" is allowed per 7 days without breaking the chain.
-- Rest days are not counted in the streak length. Mirrors src/lib/streaks.ts.
create or replace function private.streak_from_days(p_days date[], p_today date, out current_streak int, out longest_streak int)
language plpgsql immutable as $$
declare
  d date;
  v_prev date;
  v_len int := 0;
  v_rest date;
begin
  longest_streak := 0;
  current_streak := 0;
  for d in select distinct x from unnest(p_days) x where x <= p_today order by 1 loop
    if v_prev is null then
      v_len := 1;
    elsif d - v_prev = 1 then
      v_len := v_len + 1;
    elsif d - v_prev = 2 and (v_rest is null or (d - 1) - v_rest >= 7) then
      v_len := v_len + 1;
      v_rest := d - 1;
    else
      v_len := 1;
      v_rest := null;
    end if;
    longest_streak := greatest(longest_streak, v_len);
    v_prev := d;
  end loop;
  if v_prev is null then
    return;
  end if;
  if p_today - v_prev <= 1 or (p_today - v_prev = 2 and (v_rest is null or (p_today - 1) - v_rest >= 7)) then
    current_streak := v_len;
  end if;
end $$;

create or replace function private.activity_days(p_user uuid)
returns date[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct d), '{}') from (
    select (created_at at time zone private.user_tz(p_user))::date d from public.xp_events
      where user_id = p_user and created_at > now() - interval '400 days'
    union
    select (attempted_at at time zone private.user_tz(p_user))::date from public.problem_attempts
      where user_id = p_user and attempted_at > now() - interval '400 days'
  ) s;
$$;

create or replace function private.revision_days(p_user uuid)
returns date[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct (completed_at at time zone private.user_tz(p_user))::date), '{}')
  from public.revision_queue
  where user_id = p_user and status = 'done' and outcome = 'success' and completed_at > now() - interval '400 days';
$$;

create or replace function private.today_for(p_user uuid)
returns date language sql stable security definer set search_path = public as $$
  select (now() at time zone private.user_tz(p_user))::date;
$$;

-- ---------------------------------------------------------------------------
-- Achievements
-- ---------------------------------------------------------------------------
create or replace function private.grant_achievement(p_user uuid, p_id text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_rows int;
  v_xp int;
begin
  insert into public.user_achievements (user_id, achievement_id)
  select p_user, id from public.achievements where id = p_id
  on conflict do nothing;
  get diagnostics v_rows = row_count;
  if v_rows > 0 then
    select xp_reward into v_xp from public.achievements where id = p_id;
    perform private.award_xp(p_user, 'achievement', 'achievement:' || p_id, null, null,
      jsonb_build_object('achievement', p_id), v_xp);
  end if;
  return v_rows > 0;
end $$;

create or replace function private.check_achievements(p_user uuid)
returns text[] language plpgsql security definer set search_path = public as $$
declare
  v_new text[] := '{}';
  v_solved int;
  v_completed int;
  v_mastered int;
  v_streak record;
  v_revisions int;
  v_sessions int;
  v_focus int;
  v_mocks int;
  r record;
begin
  select count(distinct problem_id) into v_solved from public.problem_attempts
    where user_id = p_user and result in ('solved', 'solved_with_hints');
  select count(*) filter (where state in ('completed', 'mastered')), count(*) filter (where state = 'mastered')
    into v_completed, v_mastered from public.topic_progress where user_id = p_user;
  select * into v_streak from private.streak_from_days(private.activity_days(p_user), private.today_for(p_user));
  select count(*) into v_revisions from public.revision_queue where user_id = p_user and status = 'done' and outcome = 'success';
  select count(*), coalesce(sum(duration_minutes), 0) into v_sessions, v_focus
    from public.study_sessions where user_id = p_user and status = 'completed';
  select count(*) into v_mocks from public.mock_interviews where user_id = p_user and status = 'completed';

  for r in
    select * from (values
      ('first_solve', v_solved >= 1),
      ('first_independent', exists (select 1 from public.problem_attempts where user_id = p_user and independent)),
      ('first_hard', exists (select 1 from public.problem_attempts a join public.problems p on p.id = a.problem_id
                             where a.user_id = p_user and a.independent and p.difficulty = 'hard')),
      ('solves_10', v_solved >= 10),
      ('solves_50', v_solved >= 50),
      ('solves_100', v_solved >= 100),
      ('solves_200', v_solved >= 200),
      ('topic_first_complete', v_completed >= 1),
      ('topics_10_complete', v_completed >= 10),
      ('topic_first_mastery', v_mastered >= 1),
      ('topics_5_mastered', v_mastered >= 5),
      ('streak_3', v_streak.longest_streak >= 3),
      ('streak_7', v_streak.longest_streak >= 7),
      ('streak_30', v_streak.longest_streak >= 30),
      ('revisions_10', v_revisions >= 10),
      ('revisions_50', v_revisions >= 50),
      ('quiz_perfect', exists (select 1 from public.quiz_attempts where user_id = p_user and score_pct = 100)),
      ('focus_5', v_sessions >= 5),
      ('focus_600', v_focus >= 600),
      ('mock_first', v_mocks >= 1),
      ('mock_5', v_mocks >= 5),
      ('mock_strong', exists (select 1 from public.mock_interviews where user_id = p_user and status = 'completed'
                             and coalesce(partner_score_pct, score_pct) >= 80)),
      ('duo_first', exists (select 1 from public.xp_events where user_id = p_user and event_type = 'duo_topic')),
      ('challenge_first', exists (select 1 from public.challenge_progress where user_id = p_user and claimed_at is not null))
    ) as t(id, ok)
  loop
    if r.ok and private.grant_achievement(p_user, r.id) then
      v_new := v_new || r.id;
    end if;
  end loop;
  return v_new;
end $$;

-- ---------------------------------------------------------------------------
-- Topic progress: Not Started -> Learning -> Practicing -> Completed -> Mastered
-- ---------------------------------------------------------------------------
create or replace function private.recompute_topic(p_user uuid, p_topic text)
returns public.learning_state language plpgsql security definer set search_path = public as $$
declare
  t public.topics;
  tp public.topic_progress;
  v_core int;
  v_solved int := 0;
  v_indep int := 0;
  v_attempts int := 0;
  v_quiz_attempts int := 0;
  v_has_quiz boolean;
  v_check_total int;
  v_checked int;
  v_revs int;
  req jsonb;
  mreq jsonb;
  v_completed boolean;
  v_mastered boolean;
  v_state public.learning_state;
  v_practice_ratio numeric;
  v_indep_ratio numeric;
  v_score int;
  v_mate uuid;
begin
  select * into t from public.topics where id = p_topic;
  if not found then
    return null;
  end if;
  insert into public.topic_progress (user_id, topic_id) values (p_user, p_topic) on conflict do nothing;
  select * into tp from public.topic_progress where user_id = p_user and topic_id = p_topic for update;

  select count(*) into v_core from public.problem_topics where topic_id = p_topic and is_core;
  select count(distinct a.problem_id) filter (where a.result in ('solved', 'solved_with_hints') and pt.is_core),
         count(distinct a.problem_id) filter (where a.independent and pt.is_core),
         count(*)
    into v_solved, v_indep, v_attempts
    from public.problem_attempts a
    join public.problem_topics pt on pt.problem_id = a.problem_id and pt.topic_id = p_topic
    where a.user_id = p_user;
  select count(*) into v_quiz_attempts from public.quiz_attempts where user_id = p_user and topic_id = p_topic;
  v_has_quiz := exists (select 1 from public.quiz_questions where topic_id = p_topic);
  v_check_total := coalesce(array_length(t.checklist, 1), 0);
  select count(*) into v_checked from public.topic_checklist
    where user_id = p_user and topic_id = p_topic and item_index < v_check_total;
  select count(*) into v_revs from public.revision_queue r
    where r.user_id = p_user and r.status = 'done' and r.outcome = 'success'
      and (r.topic_id = p_topic or r.problem_id in (select problem_id from public.problem_topics where topic_id = p_topic));

  req := t.completion_requirements;
  mreq := t.mastery_requirements;

  v_completed :=
    (not coalesce((req ->> 'notes')::boolean, true) or tp.notes_read_at is not null)
    and (req ->> 'quizPct' is null or not v_has_quiz or coalesce(tp.quiz_best_pct, 0) >= (req ->> 'quizPct')::int)
    and (v_core = 0 or req ->> 'coreSolvedPct' is null or v_solved * 100 >= (req ->> 'coreSolvedPct')::int * v_core)
    and (not coalesce((req ->> 'checklist')::boolean, false) or v_checked >= v_check_total);

  v_mastered := v_completed
    and (mreq ->> 'quizPct' is null or not v_has_quiz or coalesce(tp.quiz_best_pct, 0) >= (mreq ->> 'quizPct')::int)
    and (v_core = 0 or mreq ->> 'independentCorePct' is null or v_indep * 100 >= (mreq ->> 'independentCorePct')::int * v_core)
    and v_revs >= coalesce((mreq ->> 'revisionsPassed')::int, 0);

  -- Completion and mastery are milestones: once earned they are kept.
  v_state := case
    when v_mastered or tp.mastered_at is not null then 'mastered'
    when v_completed or tp.completed_at is not null then 'completed'
    when v_attempts > 0 or v_quiz_attempts > 0 then 'practicing'
    when tp.notes_read_at is not null or v_checked > 0 then 'learning'
    else 'not_started' end;

  if v_core > 0 then
    v_practice_ratio := least(1, v_solved::numeric / v_core);
    v_indep_ratio := least(1, v_indep::numeric / v_core);
  elsif v_check_total > 0 then
    v_practice_ratio := v_checked::numeric / v_check_total;
    v_indep_ratio := v_practice_ratio;
  else
    v_practice_ratio := coalesce(tp.quiz_best_pct, 0) / 100.0;
    v_indep_ratio := v_practice_ratio;
  end if;
  v_score := round(
      10 * (case when tp.notes_read_at is not null then 1 else 0 end)
    + 25 * coalesce(tp.quiz_best_pct, 0) / 100.0
    + 25 * v_practice_ratio
    + 25 * v_indep_ratio
    + 15 * least(1, v_revs / 2.0));

  update public.topic_progress set
    state = v_state,
    mastery_score = least(100, greatest(0, v_score)),
    completed_at = case when v_state in ('completed', 'mastered') then coalesce(completed_at, now()) else completed_at end,
    mastered_at = case when v_state = 'mastered' then coalesce(mastered_at, now()) else mastered_at end,
    last_activity_at = now()
  where user_id = p_user and topic_id = p_topic;

  if v_state in ('completed', 'mastered') and tp.completed_at is null then
    perform private.award_xp(p_user, 'topic_complete', 'topic_complete:' || p_topic, p_topic);
    -- Schedule a retention check of the whole topic a week later.
    insert into public.revision_queue (user_id, topic_id, due_at, interval_days, step, reason)
    values (p_user, p_topic, now() + make_interval(days => private.srs_interval(2)), private.srs_interval(2), 2, 'topic_review')
    on conflict do nothing;
    -- Cooperative bonus when both partners have completed the topic.
    v_mate := private.groupmate(p_user);
    if v_mate is not null and exists (select 1 from public.topic_progress
        where user_id = v_mate and topic_id = p_topic and state in ('completed', 'mastered')) then
      perform private.award_xp(p_user, 'duo_topic', 'duo_topic:' || p_topic, p_topic);
      perform private.award_xp(v_mate, 'duo_topic', 'duo_topic:' || p_topic, p_topic);
      perform private.check_achievements(v_mate);
    end if;
  end if;
  if v_state = 'mastered' and tp.mastered_at is null then
    perform private.award_xp(p_user, 'topic_mastered', 'topic_mastered:' || p_topic, p_topic);
  end if;
  return v_state;
end $$;

create or replace function private.topic_states(p_user uuid, p_topics text[])
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v jsonb := '[]'::jsonb;
  t text;
begin
  foreach t in array coalesce(p_topics, '{}') loop
    v := v || jsonb_build_object('topicId', t, 'state', private.recompute_topic(p_user, t));
  end loop;
  return v;
end $$;

-- ---------------------------------------------------------------------------
-- Onboarding and profile
-- ---------------------------------------------------------------------------
create or replace function public.save_profile_basics(p_display_name text, p_language text, p_timezone text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_name text := btrim(p_display_name);
begin
  if v_name is null or char_length(v_name) < 1 or char_length(v_name) > 40 then
    raise exception 'invalid_display_name';
  end if;
  if p_language not in ('cpp', 'java', 'python', 'javascript', 'go') then
    raise exception 'invalid_language';
  end if;
  update public.profiles set
    display_name = v_name,
    preferred_language = p_language,
    timezone = case when p_timezone is not null and exists (select 1 from pg_timezone_names where name = p_timezone)
                    then p_timezone else timezone end,
    onboarding_step = case when onboarding_step = 'profile' then 'character' else onboarding_step end
  where id = v_uid;
end $$;

create or replace function public.choose_avatar(p_avatar_id text)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := private.uid();
begin
  if not exists (select 1 from public.avatars where id = p_avatar_id) then
    raise exception 'invalid_avatar';
  end if;
  update public.profiles set
    avatar_id = p_avatar_id,
    onboarding_step = case when onboarding_step in ('profile', 'character') then 'group' else onboarding_step end
  where id = v_uid;
end $$;

create or replace function public.update_cosmetics(p_accessory text, p_tint text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_level int := private.level_for_xp(private.total_xp(v_uid));
  v_c jsonb;
begin
  if p_accessory is not null and not exists (
      select 1 from public.cosmetics where id = p_accessory and kind = 'accessory' and unlock_level <= v_level) then
    raise exception 'cosmetic_locked';
  end if;
  if p_tint is not null and not exists (
      select 1 from public.cosmetics where id = p_tint and kind = 'tint' and unlock_level <= v_level) then
    raise exception 'cosmetic_locked';
  end if;
  v_c := jsonb_build_object('accessory', p_accessory, 'tint', p_tint);
  update public.profiles set cosmetics = v_c where id = v_uid;
  return v_c;
end $$;

-- ---------------------------------------------------------------------------
-- Groups and invitations
-- ---------------------------------------------------------------------------
create or replace function public.create_group(p_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_gid uuid;
  v_name text := btrim(p_name);
begin
  if v_name is null or char_length(v_name) < 1 or char_length(v_name) > 60 then
    raise exception 'invalid_group_name';
  end if;
  if exists (select 1 from public.group_members where user_id = v_uid and status = 'active') then
    raise exception 'already_in_group';
  end if;
  insert into public.study_groups (name, owner_id) values (v_name, v_uid) returning id into v_gid;
  insert into public.group_members (group_id, user_id, role) values (v_gid, v_uid, 'owner');
  update public.profiles set onboarding_step = 'done' where id = v_uid and onboarding_step = 'group';
  return v_gid;
end $$;

-- Returns the plaintext token exactly once; only its SHA-256 hash is stored.
create or replace function public.create_invitation()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_gid uuid;
  v_token text;
  v_expires timestamptz;
  v_max int;
begin
  select group_id into v_gid from public.group_members where user_id = v_uid and status = 'active';
  if v_gid is null then
    raise exception 'not_in_group';
  end if;
  select coalesce((settings ->> 'maxMembers')::int, 2) into v_max from public.study_groups where id = v_gid;
  if (select count(*) from public.group_members where group_id = v_gid and status = 'active') >= v_max then
    raise exception 'group_full';
  end if;
  -- Only one live invitation per group.
  update public.group_invitations set revoked_at = now()
    where group_id = v_gid and used_at is null and revoked_at is null;
  v_token := encode(sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text || clock_timestamp()::text, 'UTF8')), 'hex');
  v_expires := now() + make_interval(hours => private.cfg_int('invite_ttl_hours', 72));
  insert into public.group_invitations (group_id, token_hash, created_by, expires_at)
  values (v_gid, encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), v_uid, v_expires);
  return jsonb_build_object('token', v_token, 'expiresAt', v_expires);
end $$;

create or replace function public.revoke_invitations()
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := private.uid();
begin
  update public.group_invitations set revoked_at = now()
  where group_id = public.my_group_id() and used_at is null and revoked_at is null and v_uid is not null;
end $$;

-- Lets the holder of a token see what they are joining before accepting.
create or replace function public.preview_invitation(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  inv public.group_invitations;
  v_group text;
  v_inviter text;
  v_members int;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('status', 'invalid');
  end if;
  select * into inv from public.group_invitations where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  if not found then
    return jsonb_build_object('status', 'invalid');
  end if;
  select g.name, p.display_name into v_group, v_inviter
    from public.study_groups g join public.profiles p on p.id = inv.created_by where g.id = inv.group_id;
  select count(*) into v_members from public.group_members where group_id = inv.group_id and status = 'active';
  return jsonb_build_object(
    'status', case
      when inv.revoked_at is not null then 'revoked'
      when inv.used_at is not null then 'used'
      when inv.expires_at < now() then 'expired'
      when exists (select 1 from public.group_members where group_id = inv.group_id and user_id = v_uid and status = 'active') then 'already_member'
      when v_members >= 2 then 'full'
      else 'valid' end,
    'groupName', v_group,
    'inviterName', v_inviter,
    'expiresAt', inv.expires_at);
end $$;

create or replace function public.accept_invitation(p_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  inv public.group_invitations;
  v_max int;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_invitation';
  end if;
  select * into inv from public.group_invitations
    where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') for update;
  if not found then
    raise exception 'invalid_invitation';
  end if;
  if inv.revoked_at is not null then
    raise exception 'invitation_revoked';
  end if;
  if inv.used_at is not null then
    raise exception 'invitation_used';
  end if;
  if inv.expires_at < now() then
    raise exception 'invitation_expired';
  end if;
  if exists (select 1 from public.group_members where user_id = v_uid and status = 'active') then
    raise exception 'already_in_group';
  end if;
  -- Lock the group so two simultaneous joins cannot exceed the member limit.
  select coalesce((settings ->> 'maxMembers')::int, 2) into v_max from public.study_groups where id = inv.group_id for update;
  if (select count(*) from public.group_members where group_id = inv.group_id and status = 'active') >= v_max then
    raise exception 'group_full';
  end if;
  insert into public.group_members (group_id, user_id, role, status, joined_at, left_at)
  values (inv.group_id, v_uid, 'member', 'active', now(), null)
  on conflict (group_id, user_id) do update set status = 'active', joined_at = now(), left_at = null, role = 'member';
  update public.group_invitations set used_at = now(), used_by = v_uid where id = inv.id;
  update public.profiles set onboarding_step = 'done' where id = v_uid and onboarding_step = 'group';
  return inv.group_id;
end $$;

create or replace function public.leave_group()
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_gid uuid;
  v_next uuid;
begin
  select group_id into v_gid from public.group_members where user_id = v_uid and status = 'active';
  if v_gid is null then
    raise exception 'not_in_group';
  end if;
  update public.group_members set status = 'left', left_at = now() where group_id = v_gid and user_id = v_uid;
  update public.group_invitations set revoked_at = now() where group_id = v_gid and used_at is null and revoked_at is null;
  select user_id into v_next from public.group_members where group_id = v_gid and status = 'active' limit 1;
  if v_next is not null and (select owner_id from public.study_groups where id = v_gid) = v_uid then
    update public.study_groups set owner_id = v_next where id = v_gid;
    update public.group_members set role = 'owner' where group_id = v_gid and user_id = v_next;
  end if;
  update public.profiles set onboarding_step = 'group' where id = v_uid;
end $$;

-- ---------------------------------------------------------------------------
-- Learning activity
-- ---------------------------------------------------------------------------
create or replace function public.mark_notes_read(p_topic text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_xp int;
  v_state public.learning_state;
begin
  if not exists (select 1 from public.topics where id = p_topic) then
    raise exception 'invalid_topic';
  end if;
  insert into public.topic_progress (user_id, topic_id, notes_read_at) values (v_uid, p_topic, now())
  on conflict (user_id, topic_id) do update set notes_read_at = coalesce(public.topic_progress.notes_read_at, now());
  v_xp := private.award_xp(v_uid, 'notes_read', 'notes_read:' || p_topic, p_topic);
  v_state := private.recompute_topic(v_uid, p_topic);
  return jsonb_build_object('xpAwarded', v_xp, 'state', v_state, 'newAchievements', to_jsonb(private.check_achievements(v_uid)));
end $$;

create or replace function public.toggle_checklist_item(p_topic text, p_index int, p_checked boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_total int;
  v_state public.learning_state;
begin
  select coalesce(array_length(checklist, 1), 0) into v_total from public.topics where id = p_topic;
  if v_total is null then
    raise exception 'invalid_topic';
  end if;
  if p_index is null or p_index < 0 or p_index >= v_total then
    raise exception 'invalid_checklist_item';
  end if;
  if p_checked then
    insert into public.topic_checklist (user_id, topic_id, item_index) values (v_uid, p_topic, p_index) on conflict do nothing;
  else
    delete from public.topic_checklist where user_id = v_uid and topic_id = p_topic and item_index = p_index;
  end if;
  v_state := private.recompute_topic(v_uid, p_topic);
  return jsonb_build_object('state', v_state, 'newAchievements', to_jsonb(private.check_achievements(v_uid)));
end $$;

create or replace function public.log_attempt(
  p_problem text,
  p_result public.attempt_result,
  p_hints_used int default 0,
  p_viewed_solution boolean default false,
  p_duration_minutes int default null,
  p_confidence int default null,
  p_notes text default null,
  p_revision_id uuid default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  p public.problems;
  v_topic text;
  v_topics text[];
  v_attempt uuid;
  v_independent boolean;
  v_solved boolean;
  v_xp int := 0;
  rev public.revision_queue;
  v_is_revision boolean := false;
  v_next_step int;
  v_rev_out jsonb := null;
begin
  select * into p from public.problems where id = p_problem;
  if not found then
    raise exception 'invalid_problem';
  end if;
  if (select count(*) from public.problem_attempts where user_id = v_uid and attempted_at > now() - interval '1 hour')
     >= private.cfg_int('attempts_per_hour_limit', 60) then
    raise exception 'rate_limited';
  end if;
  if p_hints_used is null or p_hints_used < 0 or p_hints_used > 10 then
    raise exception 'invalid_hints';
  end if;
  if p_duration_minutes is not null and (p_duration_minutes < 0 or p_duration_minutes > 600) then
    raise exception 'invalid_duration';
  end if;
  if p_confidence is not null and (p_confidence < 1 or p_confidence > 5) then
    raise exception 'invalid_confidence';
  end if;

  v_independent := p_result = 'solved' and p_hints_used = 0 and not coalesce(p_viewed_solution, false);
  v_solved := p_result in ('solved', 'solved_with_hints');

  -- Revision: explicit id, or an already-due pending review for this problem.
  if p_revision_id is not null then
    select * into rev from public.revision_queue
      where id = p_revision_id and user_id = v_uid and problem_id = p_problem and status = 'pending' for update;
    if not found then
      raise exception 'invalid_revision';
    end if;
  else
    select * into rev from public.revision_queue
      where user_id = v_uid and problem_id = p_problem and status = 'pending' and due_at <= now() for update;
  end if;
  v_is_revision := rev.id is not null;

  insert into public.problem_attempts (user_id, problem_id, result, hints_used, viewed_solution,
    duration_minutes, confidence, notes, is_revision, revision_id)
  values (v_uid, p_problem, p_result, p_hints_used, coalesce(p_viewed_solution, false),
    p_duration_minutes, p_confidence, nullif(btrim(p_notes), ''), v_is_revision, rev.id)
  returning id into v_attempt;

  select topic_id into v_topic from public.problem_topics where problem_id = p_problem
    order by is_core desc, sort_order limit 1;
  select array_agg(topic_id) into v_topics from public.problem_topics where problem_id = p_problem;

  -- First-time solve rewards (independent and assisted are separate, each once per problem).
  if v_independent then
    v_xp := v_xp + private.award_xp(v_uid, 'solve_' || p.difficulty, 'solve:' || p_problem, v_topic, p_problem,
      jsonb_build_object('attemptId', v_attempt));
  elsif v_solved then
    v_xp := v_xp + private.award_xp(v_uid, 'assisted_' || p.difficulty, 'assisted:' || p_problem, v_topic, p_problem,
      jsonb_build_object('attemptId', v_attempt));
  end if;

  if v_is_revision then
    update public.revision_queue set status = 'done', completed_at = now(),
      outcome = case when v_independent then 'success' else 'fail' end
      where id = rev.id;
    if v_independent then
      if rev.due_at <= now() + interval '12 hours' then
        v_xp := v_xp + private.award_xp(v_uid, 'revision_success', 'revision:' || rev.id, v_topic, p_problem);
      end if;
      v_next_step := rev.step + 1;
      if v_next_step < private.srs_steps() then
        insert into public.revision_queue (user_id, problem_id, due_at, interval_days, step, reason)
        values (v_uid, p_problem, now() + make_interval(days => private.srs_interval(v_next_step)),
                private.srs_interval(v_next_step), v_next_step, 'scheduled');
      end if;
    else
      insert into public.revision_queue (user_id, problem_id, due_at, interval_days, step, reason)
      values (v_uid, p_problem, now() + make_interval(days => private.srs_interval(0)), private.srs_interval(0), 0,
              case when v_solved then 'hinted' else 'failed' end);
    end if;
    v_rev_out := jsonb_build_object('revisionId', rev.id, 'outcome', case when v_independent then 'success' else 'fail' end);
  else
    if v_independent then
      -- Retention check later; keep an earlier review if one is already pending.
      insert into public.revision_queue (user_id, problem_id, due_at, interval_days, step, reason)
      values (v_uid, p_problem, now() + make_interval(days => private.srs_interval(2)), private.srs_interval(2), 2, 'scheduled')
      on conflict do nothing;
    else
      -- Struggled: review soon. Pull an existing pending review earlier rather than duplicating it.
      insert into public.revision_queue (user_id, problem_id, due_at, interval_days, step, reason)
      values (v_uid, p_problem,
              now() + make_interval(days => private.srs_interval(case when v_solved then 1 else 0 end)),
              private.srs_interval(case when v_solved then 1 else 0 end),
              case when v_solved then 1 else 0 end,
              case when v_solved then 'hinted' else 'failed' end)
      on conflict (user_id, problem_id) where status = 'pending' and problem_id is not null
      do update set due_at = least(public.revision_queue.due_at, excluded.due_at),
                    step = least(public.revision_queue.step, excluded.step),
                    interval_days = least(public.revision_queue.interval_days, excluded.interval_days),
                    reason = excluded.reason;
    end if;
  end if;

  return jsonb_build_object(
    'attemptId', v_attempt,
    'independent', v_independent,
    'xpAwarded', v_xp,
    'revision', v_rev_out,
    'topics', private.topic_states(v_uid, v_topics),
    'newAchievements', to_jsonb(private.check_achievements(v_uid)));
end $$;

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
  select count(*) into v_total from public.quiz_questions where topic_id = p_topic;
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
    select qq.id, k.correct_index, k.explanation, jsonb_array_length(qq.options) n
    from public.quiz_questions qq join public.quiz_answer_keys k on k.question_id = qq.id
    where qq.topic_id = p_topic order by qq.sort_order, qq.id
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
  -- Store per-question correctness (not the answer key) so missed concepts can be revised later.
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

  -- A due topic review is answered by retaking the assessment.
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

create or replace function public.skip_revision(p_revision_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := private.uid();
begin
  -- Skipping postpones by one day; it never awards XP.
  update public.revision_queue set due_at = greatest(due_at, now()) + interval '1 day'
  where id = p_revision_id and user_id = v_uid and status = 'pending';
  if not found then
    raise exception 'invalid_revision';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Focus sessions (duration measured by the server clock)
-- ---------------------------------------------------------------------------
create or replace function public.start_session(p_planned_minutes int, p_goal text default null, p_topic text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_id uuid;
begin
  if p_planned_minutes is null or p_planned_minutes < 5 or p_planned_minutes > 180 then
    raise exception 'invalid_duration';
  end if;
  if p_topic is not null and not exists (select 1 from public.topics where id = p_topic) then
    raise exception 'invalid_topic';
  end if;
  -- Abandon sessions that were left running far past their plan.
  update public.study_sessions set status = 'abandoned', ended_at = now(), duration_minutes = 0
  where user_id = v_uid and status = 'active' and started_at + make_interval(mins => planned_minutes + 60) < now();
  if exists (select 1 from public.study_sessions where user_id = v_uid and status = 'active') then
    raise exception 'session_active';
  end if;
  insert into public.study_sessions (user_id, group_id, topic_id, goal, planned_minutes)
  values (v_uid, public.my_group_id(), p_topic, nullif(btrim(p_goal), ''), p_planned_minutes)
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.end_session(p_session_id uuid, p_summary text default null, p_abandon boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  s public.study_sessions;
  v_minutes int;
  v_status text;
  v_xp int := 0;
  v_today_count int;
begin
  select * into s from public.study_sessions where id = p_session_id and user_id = v_uid and status = 'active' for update;
  if not found then
    raise exception 'invalid_session';
  end if;
  v_minutes := least(floor(extract(epoch from now() - s.started_at) / 60)::int, s.planned_minutes + 15);
  v_status := case when coalesce(p_abandon, false) or v_minutes < 5 then 'abandoned' else 'completed' end;
  update public.study_sessions set status = v_status, ended_at = now(), duration_minutes = v_minutes,
    summary = nullif(btrim(p_summary), '')
  where id = s.id;

  if v_status = 'completed' and v_minutes >= private.cfg_int('session_min_minutes', 20) then
    select count(*) into v_today_count from public.xp_events
      where user_id = v_uid and event_type = 'session_complete'
        and (created_at at time zone private.user_tz(v_uid))::date = private.today_for(v_uid);
    if v_today_count < private.cfg_int('session_daily_xp_cap', 4) then
      v_xp := private.award_xp(v_uid, 'session_complete', 'session:' || s.id, s.topic_id, null,
        jsonb_build_object('minutes', v_minutes),
        least(40, (select points from public.xp_rules where event_type = 'session_complete') + 5 * (v_minutes / 25)));
    end if;
  end if;
  return jsonb_build_object('status', v_status, 'minutes', v_minutes, 'xpAwarded', v_xp,
    'newAchievements', to_jsonb(private.check_achievements(v_uid)));
end $$;

-- ---------------------------------------------------------------------------
-- Weekly challenges (lifetime XP is never reset; weekly views just filter by date)
-- ---------------------------------------------------------------------------
create or replace function private.week_start(p_at timestamptz default now())
returns date language sql stable as $$
  select date_trunc('week', p_at at time zone 'UTC')::date;
$$;

create or replace function private.challenge_metric(p_user uuid, p_metric text, p_from timestamptz, p_to timestamptz)
returns int language plpgsql stable security definer set search_path = public as $$
declare v int;
begin
  case p_metric
    when 'solves' then
      select count(distinct problem_id) into v from public.problem_attempts
        where user_id = p_user and result in ('solved', 'solved_with_hints') and attempted_at >= p_from and attempted_at < p_to;
    when 'independent_solves' then
      select count(distinct problem_id) into v from public.problem_attempts
        where user_id = p_user and independent and attempted_at >= p_from and attempted_at < p_to;
    when 'hard_solves' then
      select count(distinct a.problem_id) into v from public.problem_attempts a join public.problems p on p.id = a.problem_id
        where a.user_id = p_user and a.independent and p.difficulty = 'hard' and a.attempted_at >= p_from and a.attempted_at < p_to;
    when 'revisions' then
      select count(*) into v from public.revision_queue
        where user_id = p_user and status = 'done' and outcome = 'success' and completed_at >= p_from and completed_at < p_to;
    when 'focus_minutes' then
      select coalesce(sum(duration_minutes), 0) into v from public.study_sessions
        where user_id = p_user and status = 'completed' and ended_at >= p_from and ended_at < p_to;
    when 'quiz_passes' then
      select count(distinct qa.topic_id) into v from public.quiz_attempts qa join public.topics t on t.id = qa.topic_id
        where qa.user_id = p_user and qa.score_pct >= coalesce((t.completion_requirements ->> 'quizPct')::int, 70)
          and qa.created_at >= p_from and qa.created_at < p_to;
    when 'active_days' then
      select count(distinct (created_at at time zone private.user_tz(p_user))::date) into v from public.xp_events
        where user_id = p_user and created_at >= p_from and created_at < p_to;
    else
      v := 0;
  end case;
  return coalesce(v, 0);
end $$;

create or replace function public.ensure_weekly_challenges()
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_gid uuid := public.my_group_id();
  v_week date := private.week_start();
begin
  if v_gid is null or v_uid is null then
    return;
  end if;
  insert into public.weekly_challenges (group_id, template_id, week_start, starts_at, ends_at,
    title, description, metric, target, scope, xp_reward)
  select v_gid, t.id, v_week, v_week::timestamp at time zone 'UTC', (v_week + 7)::timestamp at time zone 'UTC',
    t.title, t.description, t.metric, t.target, t.scope, t.xp_reward
  from public.challenge_templates t where t.active
  on conflict (group_id, week_start, template_id) do nothing;
end $$;

-- Current-week challenges with live progress for both members.
create or replace function public.get_challenges(p_week date default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_gid uuid := public.my_group_id();
  v_out jsonb := '[]'::jsonb;
  c record;
  m record;
  v_members jsonb;
  v_progress int;
  v_total int;
begin
  if v_gid is null then
    return v_out;
  end if;
  for c in select * from public.weekly_challenges
           where group_id = v_gid and week_start = coalesce(p_week, private.week_start()) order by scope desc, title
  loop
    v_members := '[]'::jsonb;
    v_total := 0;
    for m in select user_id from public.group_members where group_id = v_gid and status = 'active' loop
      v_progress := private.challenge_metric(m.user_id, c.metric, c.starts_at, c.ends_at);
      v_total := v_total + v_progress;
      insert into public.challenge_progress (challenge_id, user_id, progress) values (c.id, m.user_id, v_progress)
      on conflict (challenge_id, user_id) do update set progress = excluded.progress;
      v_members := v_members || jsonb_build_object('userId', m.user_id, 'progress', v_progress,
        'claimedAt', (select claimed_at from public.challenge_progress where challenge_id = c.id and user_id = m.user_id));
    end loop;
    v_out := v_out || jsonb_build_object('id', c.id, 'title', c.title, 'description', c.description,
      'metric', c.metric, 'target', c.target, 'scope', c.scope, 'xpReward', c.xp_reward,
      'startsAt', c.starts_at, 'endsAt', c.ends_at, 'members', v_members, 'groupProgress', v_total);
  end loop;
  return v_out;
end $$;

create or replace function public.claim_challenge(p_challenge uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  c public.weekly_challenges;
  v_progress int;
  v_xp int;
begin
  select * into c from public.weekly_challenges where id = p_challenge;
  if not found or not public.is_group_member(c.group_id) then
    raise exception 'invalid_challenge';
  end if;
  if now() > c.ends_at + interval '2 days' then
    raise exception 'challenge_closed';
  end if;
  if c.scope = 'shared' then
    select coalesce(sum(private.challenge_metric(user_id, c.metric, c.starts_at, c.ends_at)), 0) into v_progress
    from public.group_members where group_id = c.group_id and status = 'active';
  else
    v_progress := private.challenge_metric(v_uid, c.metric, c.starts_at, c.ends_at);
  end if;
  if v_progress < c.target then
    raise exception 'challenge_incomplete';
  end if;
  insert into public.challenge_progress (challenge_id, user_id, progress, completed_at, claimed_at)
  values (c.id, v_uid, v_progress, now(), now())
  on conflict (challenge_id, user_id) do update set completed_at = coalesce(public.challenge_progress.completed_at, now()),
    claimed_at = coalesce(public.challenge_progress.claimed_at, now());
  v_xp := private.award_xp(v_uid, 'challenge', 'challenge:' || c.id, null, null,
    jsonb_build_object('challenge', c.title), c.xp_reward);
  return jsonb_build_object('xpAwarded', v_xp, 'newAchievements', to_jsonb(private.check_achievements(v_uid)));
end $$;

-- ---------------------------------------------------------------------------
-- Mock interviews
-- ---------------------------------------------------------------------------
create or replace function public.start_mock(p_kind text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_id uuid;
  v_problems text[] := '{}';
  v_prompts text[] := '{}';
  v_limit int;
begin
  if p_kind not in ('dsa', 'system_design', 'lld', 'behavioral') then
    raise exception 'invalid_mock_kind';
  end if;
  update public.mock_interviews set status = 'abandoned', ended_at = now()
    where user_id = v_uid and status = 'in_progress' and started_at < now() - interval '3 hours';
  if exists (select 1 from public.mock_interviews where user_id = v_uid and status = 'in_progress') then
    raise exception 'mock_active';
  end if;
  if p_kind = 'dsa' then
    v_limit := 45;
    -- One medium and one medium/hard the user has not yet solved independently.
    select array_agg(id) into v_problems from (
      (select id from public.problems where difficulty = 'medium' and not is_premium
         and id not in (select problem_id from public.problem_attempts where user_id = v_uid and independent)
       order by random() limit 1)
      union all
      (select id from public.problems where difficulty in ('medium', 'hard') and not is_premium
         and id not in (select problem_id from public.problem_attempts where user_id = v_uid and independent)
       order by random() limit 1)) s;
    if v_problems is null or array_length(v_problems, 1) < 2 or v_problems[1] = v_problems[2] then
      select array_agg(id) into v_problems from (
        select id from public.problems where difficulty <> 'easy' and not is_premium order by random() limit 2) s;
    end if;
  else
    v_limit := case p_kind when 'system_design' then 45 when 'lld' then 60 else 30 end;
    select array_agg(x) into v_prompts from (
      select x from jsonb_array_elements_text(coalesce(private.cfg('mock_prompts') -> p_kind, '[]'::jsonb)) x
      order by random() limit case when p_kind = 'behavioral' then 3 else 1 end) s;
    if v_prompts is null then
      raise exception 'no_mock_prompts';
    end if;
  end if;
  insert into public.mock_interviews (user_id, kind, time_limit_minutes, problem_ids, prompts)
  values (v_uid, p_kind, v_limit, coalesce(v_problems, '{}'), coalesce(v_prompts, '{}'))
  returning id into v_id;
  return v_id;
end $$;

create or replace function private.rubric_pct(p_rubric jsonb)
returns int language plpgsql immutable as $$
declare
  v_sum numeric := 0;
  v_n int := 0;
  r record;
begin
  if p_rubric is null or jsonb_typeof(p_rubric) <> 'object' then
    raise exception 'invalid_rubric';
  end if;
  for r in select key, value from jsonb_each(p_rubric) loop
    if jsonb_typeof(r.value) <> 'number' or (r.value #>> '{}')::numeric not in (1, 2, 3, 4) then
      raise exception 'invalid_rubric';
    end if;
    v_sum := v_sum + (r.value #>> '{}')::numeric - 1;
    v_n := v_n + 1;
  end loop;
  if v_n < 3 or v_n > 8 then
    raise exception 'invalid_rubric';
  end if;
  return round(v_sum / (3 * v_n) * 100);
end $$;

create or replace function public.complete_mock(p_mock uuid, p_rubric jsonb, p_solved_count int default null, p_notes text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  m public.mock_interviews;
  v_minutes int;
  v_score int;
  v_prev_best int;
  v_xp int := 0;
begin
  select * into m from public.mock_interviews where id = p_mock and user_id = v_uid and status = 'in_progress' for update;
  if not found then
    raise exception 'invalid_mock';
  end if;
  v_minutes := least(floor(extract(epoch from now() - m.started_at) / 60)::int, m.time_limit_minutes + 30);
  v_score := private.rubric_pct(p_rubric);
  if m.kind = 'dsa' then
    if p_solved_count is null or p_solved_count < 0 or p_solved_count > coalesce(array_length(m.problem_ids, 1), 0) then
      raise exception 'invalid_solved_count';
    end if;
    v_score := round(0.6 * v_score + 0.4 * 100.0 * p_solved_count / greatest(1, array_length(m.problem_ids, 1)));
  end if;
  select max(score_pct) into v_prev_best from public.mock_interviews where user_id = v_uid and kind = m.kind and status = 'completed';
  update public.mock_interviews set status = 'completed', ended_at = now(), duration_minutes = v_minutes,
    rubric = p_rubric, score_pct = v_score, solved_count = p_solved_count, notes = nullif(btrim(p_notes), '')
  where id = m.id;
  if v_minutes >= 15 then
    v_xp := private.award_xp(v_uid, 'mock_complete', 'mock:' || m.id, null, null, jsonb_build_object('kind', m.kind));
    if v_prev_best is not null and v_score >= v_prev_best + 10 then
      v_xp := v_xp + private.award_xp(v_uid, 'personal_best', 'pb_mock:' || m.kind || ':' || (v_score / 10), null, null,
        jsonb_build_object('kind', m.kind, 'score', v_score));
    end if;
  end if;
  return jsonb_build_object('scorePct', v_score, 'minutes', v_minutes, 'xpAwarded', v_xp,
    'newAchievements', to_jsonb(private.check_achievements(v_uid)));
end $$;

-- The partner can score a completed mock, giving stronger evidence than self-assessment.
create or replace function public.review_mock(p_mock uuid, p_rubric jsonb, p_feedback text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  m public.mock_interviews;
  v_score int;
  v_xp int;
begin
  select * into m from public.mock_interviews where id = p_mock and status = 'completed' for update;
  if not found or m.user_id = v_uid or not public.can_view_user(m.user_id) then
    raise exception 'invalid_mock';
  end if;
  v_score := private.rubric_pct(p_rubric);
  update public.mock_interviews set reviewer_id = v_uid, partner_rubric = p_rubric, partner_score_pct = v_score,
    partner_feedback = nullif(btrim(p_feedback), '') where id = m.id;
  v_xp := private.award_xp(v_uid, 'mock_review', 'mock_review:' || m.id);
  perform private.check_achievements(m.user_id);
  return jsonb_build_object('partnerScorePct', v_score, 'xpAwarded', v_xp);
end $$;

-- ---------------------------------------------------------------------------
-- Read models for leaderboards and comparison (scoped to the caller's group)
-- ---------------------------------------------------------------------------
create or replace function private.visible_members()
returns setof uuid language sql stable security definer set search_path = public as $$
  select auth.uid() where auth.uid() is not null
  union
  select b.user_id from public.group_members a join public.group_members b on a.group_id = b.group_id
  where a.user_id = auth.uid() and a.status = 'active' and b.status = 'active';
$$;

create or replace function public.group_leaderboard()
returns table (user_id uuid, display_name text, avatar_id text, cosmetics jsonb,
               lifetime_xp bigint, weekly_xp bigint, level int, solved bigint, independent_solved bigint,
               attempts bigint, topics_completed bigint, topics_mastered bigint,
               current_streak int, longest_streak int, revision_streak int)
language sql stable security definer set search_path = public as $$
  select p.id, p.display_name, p.avatar_id, p.cosmetics,
    coalesce(x.total, 0), coalesce(x.week, 0), private.level_for_xp(coalesce(x.total, 0)),
    coalesce(a.solved, 0), coalesce(a.indep, 0), coalesce(a.attempts, 0),
    coalesce(tp.completed, 0), coalesce(tp.mastered, 0),
    s.current_streak, s.longest_streak, rs.current_streak
  from public.profiles p
  left join lateral (select sum(points) total,
                            sum(points) filter (where created_at >= private.week_start()::timestamp at time zone 'UTC') week
                     from public.xp_events where user_id = p.id) x on true
  left join lateral (select count(distinct problem_id) filter (where result in ('solved', 'solved_with_hints')) solved,
                            count(distinct problem_id) filter (where independent) indep, count(*) attempts
                     from public.problem_attempts where user_id = p.id) a on true
  left join lateral (select count(*) filter (where state in ('completed', 'mastered')) completed,
                            count(*) filter (where state = 'mastered') mastered
                     from public.topic_progress where user_id = p.id) tp on true
  left join lateral private.streak_from_days(private.activity_days(p.id), private.today_for(p.id)) s on true
  left join lateral private.streak_from_days(private.revision_days(p.id), private.today_for(p.id)) rs on true
  where p.id in (select private.visible_members());
$$;

create or replace function public.topic_leaderboard(p_topic text)
returns table (user_id uuid, xp bigint, attempted bigint, solved bigint, independent_solved bigint,
               attempts bigint, state public.learning_state, mastery_score int, quiz_best_pct int, core_total bigint)
language sql stable security definer set search_path = public as $$
  select m.id,
    (select coalesce(sum(points), 0) from public.xp_events where user_id = m.id and topic_id = p_topic),
    (select count(distinct a.problem_id) from public.problem_attempts a join public.problem_topics pt
       on pt.problem_id = a.problem_id and pt.topic_id = p_topic where a.user_id = m.id),
    (select count(distinct a.problem_id) from public.problem_attempts a join public.problem_topics pt
       on pt.problem_id = a.problem_id and pt.topic_id = p_topic where a.user_id = m.id and a.result in ('solved', 'solved_with_hints')),
    (select count(distinct a.problem_id) from public.problem_attempts a join public.problem_topics pt
       on pt.problem_id = a.problem_id and pt.topic_id = p_topic where a.user_id = m.id and a.independent),
    (select count(*) from public.problem_attempts a join public.problem_topics pt
       on pt.problem_id = a.problem_id and pt.topic_id = p_topic where a.user_id = m.id),
    coalesce(tp.state, 'not_started'), coalesce(tp.mastery_score, 0), tp.quiz_best_pct,
    (select count(*) from public.problem_topics where topic_id = p_topic and is_core)
  from (select private.visible_members() id) m
  left join public.topic_progress tp on tp.user_id = m.id and tp.topic_id = p_topic;
$$;

-- One row per (member, topic) with any activity, for the comparison grid.
create or replace function public.compare_topics()
returns table (user_id uuid, topic_id text, state public.learning_state, mastery_score int, xp bigint, solved bigint, independent_solved bigint)
language sql stable security definer set search_path = public as $$
  with members as (select private.visible_members() id),
  xp as (select user_id, topic_id, sum(points) xp from public.xp_events
         where user_id in (select id from members) and topic_id is not null group by 1, 2),
  sol as (select a.user_id, pt.topic_id,
            count(distinct a.problem_id) filter (where a.result in ('solved', 'solved_with_hints')) solved,
            count(distinct a.problem_id) filter (where a.independent) indep
          from public.problem_attempts a join public.problem_topics pt on pt.problem_id = a.problem_id
          where a.user_id in (select id from members) group by 1, 2),
  keys as (select user_id, topic_id from public.topic_progress where user_id in (select id from members)
           union select user_id, topic_id from xp union select user_id, topic_id from sol)
  select k.user_id, k.topic_id, coalesce(tp.state, 'not_started'), coalesce(tp.mastery_score, 0),
    coalesce(xp.xp, 0), coalesce(sol.solved, 0), coalesce(sol.indep, 0)
  from keys k
  left join public.topic_progress tp on tp.user_id = k.user_id and tp.topic_id = k.topic_id
  left join xp on xp.user_id = k.user_id and xp.topic_id = k.topic_id
  left join sol on sol.user_id = k.user_id and sol.topic_id = k.topic_id;
$$;

create or replace function public.get_streaks(p_user uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_target uuid := coalesce(p_user, private.uid());
  s record;
  r record;
begin
  if not public.can_view_user(v_target) then
    raise exception 'forbidden';
  end if;
  select * into s from private.streak_from_days(private.activity_days(v_target), private.today_for(v_target));
  select * into r from private.streak_from_days(private.revision_days(v_target), private.today_for(v_target));
  return jsonb_build_object('current', s.current_streak, 'longest', s.longest_streak,
    'revisionCurrent', r.current_streak, 'revisionLongest', r.longest_streak,
    'activeDays', to_jsonb(private.activity_days(v_target)));
end $$;

-- ---------------------------------------------------------------------------
-- Function privileges: internal helpers are not callable by clients.
-- ---------------------------------------------------------------------------
revoke all on all functions in schema private from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
