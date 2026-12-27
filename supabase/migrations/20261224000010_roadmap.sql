-- Roadmap: the 12-week plan, Striver's A2Z sheet and the study-time tracker.
-- Additive: new tables and functions, plus one filter in start_mock (see the end).
-- Sheet problems are ordinary library problems, so solving them goes through log_attempt() as usual.

-- What can be ticked by hand: plan tasks and sheet lessons (seeded from content/).
create table public.roadmap_items (
  id text primary key,
  kind text not null check (kind in ('task', 'lesson'))
);

create table public.roadmap_ticks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_id text not null references public.roadmap_items (id) on delete cascade,
  ticked_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- Study time added or removed by hand, one row per day. Focus sessions already record their own
-- length in study_sessions, so a day's total is its completed sessions plus this number.
create table public.study_time_entries (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  minutes int not null default 0 check (minutes between -1440 and 1440),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table public.roadmap_items enable row level security;
alter table public.roadmap_ticks enable row level security;
alter table public.study_time_entries enable row level security;

create policy "catalog readable" on public.roadmap_items for select to anon, authenticated using (true);
create policy "visible to self and group" on public.roadmap_ticks
  for select to authenticated using (public.can_view_user(user_id));
-- Same rule as study_sessions: partners see it unless "show study status" is off.
create policy "study time visible to self and opted-in group" on public.study_time_entries
  for select to authenticated using (
    user_id = auth.uid() or (
      public.can_view_user(user_id) and coalesce(
        (select (p.preferences ->> 'showStudyStatus')::boolean from public.profiles p where p.id = user_id), true)));

revoke all on public.roadmap_items, public.roadmap_ticks, public.study_time_entries from anon, authenticated;
grant select on public.roadmap_items to anon, authenticated;
grant select on public.roadmap_ticks, public.study_time_entries to authenticated;

-- ---------------------------------------------------------------------------
-- Ticks (no XP: solving is what earns it)
-- ---------------------------------------------------------------------------
create or replace function public.set_roadmap_tick(p_item text, p_done boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
begin
  if p_done is null or not exists (select 1 from public.roadmap_items where id = p_item) then
    raise exception 'invalid_roadmap_item';
  end if;
  if p_done then
    insert into public.roadmap_ticks (user_id, item_id) values (v_uid, p_item) on conflict do nothing;
  else
    delete from public.roadmap_ticks where user_id = v_uid and item_id = p_item;
  end if;
end $$;

-- Solved problems and ticks for everyone the caller may see (RLS applies), as one JSON value so the
-- API's row limit can't cut long histories short: {"<user id>": {"solved": [...], "ticks": [...]}}.
create or replace function public.roadmap_progress()
returns jsonb language sql stable security invoker set search_path = public as $$
  select coalesce(jsonb_object_agg(p.id, jsonb_build_object(
    'solved', coalesce((select jsonb_agg(distinct a.problem_id) from public.problem_attempts a
       where a.user_id = p.id and a.result in ('solved', 'solved_with_hints')), '[]'::jsonb),
    'ticks', coalesce((select jsonb_agg(t.item_id) from public.roadmap_ticks t where t.user_id = p.id), '[]'::jsonb))), '{}'::jsonb)
  from public.profiles p;
$$;

-- ---------------------------------------------------------------------------
-- Study time
-- ---------------------------------------------------------------------------
-- Adds (or removes) minutes on a day of the current week, in the caller's time zone. A day's total
-- never drops below zero or goes past 24 hours. Earns no XP.
create or replace function public.adjust_study_time(p_day date, p_minutes int)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := private.uid();
  v_tz text := private.user_tz(v_uid);
  v_today date := private.today_for(v_uid);
  v_sessions int;
  v_manual int;
  v_total int;
begin
  if p_minutes is null or p_minutes = 0 or abs(p_minutes) > 240 then
    raise exception 'invalid_study_minutes';
  end if;
  if p_day is null or p_day > v_today or p_day < date_trunc('week', v_today::timestamp)::date then
    raise exception 'invalid_study_day';
  end if;
  insert into public.study_time_entries (user_id, day) values (v_uid, p_day) on conflict do nothing;
  select minutes into v_manual from public.study_time_entries where user_id = v_uid and day = p_day for update;
  select coalesce(sum(duration_minutes), 0) into v_sessions from public.study_sessions
    where user_id = v_uid and status = 'completed' and (ended_at at time zone v_tz)::date = p_day;
  v_total := least(1440, greatest(0, v_sessions + v_manual + p_minutes));
  update public.study_time_entries set minutes = greatest(-1440, v_total - v_sessions), updated_at = now()
    where user_id = v_uid and day = p_day;
  return v_total;
end $$;

-- ---------------------------------------------------------------------------
-- Mock interviews keep drawing from interview-style problems: the sheet's own drills
-- (traversals, implementations, star patterns) are practice, not mock questions.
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
      (select id from public.problems where difficulty = 'medium' and not is_premium and platform <> 'takeuforward'
         and id not in (select problem_id from public.problem_attempts where user_id = v_uid and independent)
       order by random() limit 1)
      union all
      (select id from public.problems where difficulty in ('medium', 'hard') and not is_premium and platform <> 'takeuforward'
         and id not in (select problem_id from public.problem_attempts where user_id = v_uid and independent)
       order by random() limit 1)) s;
    if v_problems is null or array_length(v_problems, 1) < 2 or v_problems[1] = v_problems[2] then
      select array_agg(id) into v_problems from (
        select id from public.problems where difficulty <> 'easy' and not is_premium and platform <> 'takeuforward' order by random() limit 2) s;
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

revoke execute on function public.set_roadmap_tick(text, boolean) from public, anon;
grant execute on function public.set_roadmap_tick(text, boolean) to authenticated;
revoke execute on function public.roadmap_progress() from public, anon;
grant execute on function public.roadmap_progress() to authenticated;
revoke execute on function public.adjust_study_time(date, int) from public, anon;
grant execute on function public.adjust_study_time(date, int) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.study_time_entries;
  end if;
end $$;
