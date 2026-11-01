-- Studyverse core schema: profiles, groups, curriculum catalog, progress, gamification.
-- Writes to progress/scoring tables happen only through SECURITY DEFINER RPCs
-- (see 20261101000002_functions.sql); RLS here grants read access only.

create schema if not exists private;
revoke all on schema private from public;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.learning_state as enum ('not_started', 'learning', 'practicing', 'completed', 'mastered');
create type public.attempt_result as enum ('solved', 'solved_with_hints', 'partial', 'failed');
create type public.difficulty as enum ('easy', 'medium', 'hard');

-- ---------------------------------------------------------------------------
-- Catalog: avatars and cosmetics
-- ---------------------------------------------------------------------------
create table public.avatars (
  id text primary key,
  name text not null,
  collection text not null check (collection in ('animal', 'popculture')),
  tagline text not null,
  personality text not null,
  palette jsonb not null default '{}'::jsonb,
  model_url text,               -- optional licensed GLB; null = procedural model
  attribution text,
  sort_order int not null default 0
);

create table public.cosmetics (
  id text primary key,
  name text not null,
  kind text not null check (kind in ('accessory', 'tint')),
  description text not null,
  unlock_level int not null default 1 check (unlock_level >= 1),
  value text not null,          -- accessory key or CSS colour
  sort_order int not null default 0
);

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  avatar_id text references public.avatars (id),
  preferred_language text not null default 'python'
    check (preferred_language in ('cpp', 'java', 'python', 'javascript', 'go')),
  timezone text not null default 'UTC',
  preferences jsonb not null default
    '{"theme":"light","reducedMotion":false,"showStudyStatus":true,"dailyGoalMinutes":90,"enable3d":true}'::jsonb,
  cosmetics jsonb not null default '{"accessory":null,"tint":null}'::jsonb,
  onboarding_step text not null default 'profile'
    check (onboarding_step in ('profile', 'character', 'group', 'done')),
  target_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Study groups (exactly two active members in v1)
-- ---------------------------------------------------------------------------
create table public.study_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  settings jsonb not null default '{"maxMembers":2}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.study_groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  status text not null default 'active' check (status in ('active', 'left')),
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (group_id, user_id)
);
-- A user may be active in at most one group.
create unique index group_members_one_active on public.group_members (user_id) where status = 'active';
create index group_members_group on public.group_members (group_id) where status = 'active';

create table public.group_invitations (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups (id) on delete cascade,
  token_hash text not null unique,      -- sha256 hex of the plaintext token; plaintext is never stored
  created_by uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references public.profiles (id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index group_invitations_group on public.group_invitations (group_id);

-- ---------------------------------------------------------------------------
-- Curriculum catalog
-- ---------------------------------------------------------------------------
create table public.tracks (
  id text primary key,
  code text not null unique,
  title text not null,
  summary text not null,
  overview_md text not null,
  objectives text[] not null default '{}',
  completion_criteria text not null,
  estimated_hours numeric(6, 1) not null,
  color text not null,
  icon text not null,
  sort_order int not null
);

create table public.topics (
  id text primary key,
  track_id text not null references public.tracks (id) on delete cascade,
  title text not null,
  kind text not null default 'concept' check (kind in ('concept', 'pattern', 'case_study', 'exercise')),
  summary text not null,
  objectives text[] not null default '{}',
  estimated_hours numeric(5, 1) not null,
  notes_md text not null,
  checklist text[] not null default '{}',
  -- {"notes":true,"quizPct":70,"coreSolvedPct":60,"checklist":true}
  completion_requirements jsonb not null,
  -- {"quizPct":85,"independentCorePct":70,"revisionsPassed":1}
  mastery_requirements jsonb not null,
  sort_order int not null
);
create index topics_track on public.topics (track_id, sort_order);

create table public.topic_prerequisites (
  topic_id text not null references public.topics (id) on delete cascade,
  prerequisite_id text not null references public.topics (id) on delete cascade,
  primary key (topic_id, prerequisite_id),
  check (topic_id <> prerequisite_id)
);

create table public.learning_resources (
  id text primary key,
  topic_id text references public.topics (id) on delete cascade,
  track_id text references public.tracks (id) on delete cascade,
  kind text not null check (kind in ('video', 'playlist', 'article', 'docs', 'book')),
  title text not null,
  url text not null check (url ~ '^https://'),
  instructor text not null,
  platform text not null default 'YouTube',
  language text,
  description text not null,
  playlist_title text,
  is_primary boolean not null default false,
  verification_status text not null default 'unverified'
    check (verification_status in ('verified', 'unverified', 'broken')),
  verified_at timestamptz,
  sort_order int not null default 0,
  check (topic_id is not null or track_id is not null)
);
create index learning_resources_topic on public.learning_resources (topic_id);

create table public.problems (
  id text primary key,                    -- LeetCode slug
  title text not null,
  platform text not null default 'leetcode',
  external_id int,
  url text not null check (url ~ '^https://'),
  difficulty public.difficulty not null,
  pattern text not null,
  tags text[] not null default '{}',
  estimated_minutes int not null check (estimated_minutes between 5 and 120),
  hint text,                              -- original hint written for Studyverse
  is_premium boolean not null default false
);

create table public.problem_topics (
  problem_id text not null references public.problems (id) on delete cascade,
  topic_id text not null references public.topics (id) on delete cascade,
  problem_set text not null default 'core'
    check (problem_set in ('foundation', 'core', 'pattern', 'advanced', 'timed', 'revision', 'extension')),
  is_core boolean not null default true,
  sort_order int not null default 0,
  primary key (problem_id, topic_id)
);
create index problem_topics_topic on public.problem_topics (topic_id, sort_order);

create table public.quiz_questions (
  id text primary key,
  topic_id text not null references public.topics (id) on delete cascade,
  kind text not null default 'concept' check (kind in ('concept', 'complexity', 'pattern', 'explain', 'scenario')),
  prompt text not null,
  options jsonb not null check (jsonb_typeof(options) = 'array'),
  sort_order int not null default 0
);
create index quiz_questions_topic on public.quiz_questions (topic_id, sort_order);

-- Answer keys are never readable by clients; grading happens in submit_quiz().
create table public.quiz_answer_keys (
  question_id text primary key references public.quiz_questions (id) on delete cascade,
  correct_index int not null,
  explanation text not null
);

-- ---------------------------------------------------------------------------
-- Configuration
-- ---------------------------------------------------------------------------
create table public.app_config (
  key text primary key,
  value jsonb not null,
  description text
);

create table public.xp_rules (
  event_type text primary key,
  points int not null check (points >= 0),
  description text not null,
  enabled boolean not null default true
);

-- ---------------------------------------------------------------------------
-- Learner activity
-- ---------------------------------------------------------------------------
create table public.problem_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  problem_id text not null references public.problems (id) on delete cascade,
  attempted_at timestamptz not null default now(),
  result public.attempt_result not null,
  hints_used int not null default 0 check (hints_used between 0 and 10),
  viewed_solution boolean not null default false,
  duration_minutes int check (duration_minutes between 0 and 600),
  confidence smallint check (confidence between 1 and 5),
  notes text check (char_length(notes) <= 4000),
  is_revision boolean not null default false,
  revision_id uuid,
  independent boolean generated always as (result = 'solved' and hints_used = 0 and not viewed_solution) stored
);
create index problem_attempts_user on public.problem_attempts (user_id, attempted_at desc);
create index problem_attempts_user_problem on public.problem_attempts (user_id, problem_id);

create table public.topic_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  topic_id text not null references public.topics (id) on delete cascade,
  state public.learning_state not null default 'not_started',
  notes_read_at timestamptz,
  quiz_best_pct int check (quiz_best_pct between 0 and 100),
  quiz_passed_at timestamptz,
  completed_at timestamptz,
  mastered_at timestamptz,
  mastery_score int not null default 0 check (mastery_score between 0 and 100),
  last_activity_at timestamptz not null default now(),
  primary key (user_id, topic_id)
);
create index topic_progress_topic on public.topic_progress (topic_id);

create table public.topic_checklist (
  user_id uuid not null references public.profiles (id) on delete cascade,
  topic_id text not null references public.topics (id) on delete cascade,
  item_index int not null check (item_index >= 0),
  checked_at timestamptz not null default now(),
  primary key (user_id, topic_id, item_index)
);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  topic_id text not null references public.topics (id) on delete cascade,
  correct int not null,
  total int not null check (total > 0),
  score_pct int not null check (score_pct between 0 and 100),
  answers jsonb not null,
  duration_seconds int,
  created_at timestamptz not null default now()
);
create index quiz_attempts_user on public.quiz_attempts (user_id, topic_id, created_at desc);

create table public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_type text not null,
  points int not null check (points >= 0),
  dedupe_key text not null,               -- unique per user: replaying an event can never award twice
  topic_id text references public.topics (id) on delete set null,
  problem_id text references public.problems (id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index xp_events_user_time on public.xp_events (user_id, created_at desc);
create index xp_events_topic on public.xp_events (topic_id, user_id);

create table public.achievements (
  id text primary key,
  title text not null,
  description text not null,
  icon text not null,
  category text not null,
  xp_reward int not null default 0,
  sort_order int not null default 0
);

create table public.user_achievements (
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id text not null references public.achievements (id) on delete cascade,
  awarded_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  group_id uuid references public.study_groups (id) on delete set null,
  topic_id text references public.topics (id) on delete set null,
  goal text check (char_length(goal) <= 200),
  planned_minutes int not null check (planned_minutes between 5 and 180),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_minutes int,
  status text not null default 'active' check (status in ('active', 'completed', 'abandoned')),
  summary text check (char_length(summary) <= 1000)
);
create unique index study_sessions_one_active on public.study_sessions (user_id) where status = 'active';
create index study_sessions_user on public.study_sessions (user_id, started_at desc);

create table public.revision_queue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  problem_id text references public.problems (id) on delete cascade,
  topic_id text references public.topics (id) on delete cascade,
  due_at timestamptz not null,
  interval_days int not null,
  step int not null default 0,
  reason text not null check (reason in ('failed', 'hinted', 'scheduled', 'topic_review')),
  status text not null default 'pending' check (status in ('pending', 'done', 'skipped')),
  outcome text check (outcome in ('success', 'fail')),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  check ((problem_id is null) <> (topic_id is null))
);
create unique index revision_queue_pending_problem on public.revision_queue (user_id, problem_id) where status = 'pending' and problem_id is not null;
create unique index revision_queue_pending_topic on public.revision_queue (user_id, topic_id) where status = 'pending' and topic_id is not null;
create index revision_queue_due on public.revision_queue (user_id, status, due_at);

create table public.user_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  topic_id text references public.topics (id) on delete cascade,
  problem_id text references public.problems (id) on delete cascade,
  content text not null check (char_length(content) between 1 and 10000),
  visibility text not null default 'private' check (visibility in ('private', 'group')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (topic_id is not null or problem_id is not null)
);
create index user_notes_user on public.user_notes (user_id, updated_at desc);

create table public.challenge_templates (
  id text primary key,
  title text not null,
  description text not null,
  metric text not null check (metric in ('solves', 'hard_solves', 'independent_solves', 'revisions', 'focus_minutes', 'quiz_passes', 'active_days')),
  target int not null check (target > 0),
  scope text not null check (scope in ('individual', 'shared')),
  xp_reward int not null check (xp_reward >= 0),
  active boolean not null default true
);

create table public.weekly_challenges (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups (id) on delete cascade,
  template_id text references public.challenge_templates (id) on delete set null,
  week_start date not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  title text not null,
  description text not null,
  metric text not null,
  target int not null,
  scope text not null check (scope in ('individual', 'shared')),
  xp_reward int not null,
  unique (group_id, week_start, template_id)
);
create index weekly_challenges_group on public.weekly_challenges (group_id, week_start desc);

create table public.challenge_progress (
  challenge_id uuid not null references public.weekly_challenges (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  progress int not null default 0,
  completed_at timestamptz,
  claimed_at timestamptz,
  primary key (challenge_id, user_id)
);

create table public.mock_interviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('dsa', 'system_design', 'lld', 'behavioral')),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'abandoned')),
  time_limit_minutes int not null,
  problem_ids text[] not null default '{}',
  prompts text[] not null default '{}',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_minutes int,
  rubric jsonb,                     -- {"criterion": 1..4}
  score_pct int check (score_pct between 0 and 100),
  solved_count int,
  notes text check (char_length(notes) <= 4000),
  reviewer_id uuid references public.profiles (id) on delete set null,
  partner_rubric jsonb,
  partner_score_pct int check (partner_score_pct between 0 and 100),
  partner_feedback text check (char_length(partner_feedback) <= 4000)
);
create index mock_interviews_user on public.mock_interviews (user_id, started_at desc);

-- ---------------------------------------------------------------------------
-- Authorization helpers used by RLS policies
-- ---------------------------------------------------------------------------
create or replace function public.my_group_id()
returns uuid language sql stable security definer set search_path = public as $$
  select group_id from public.group_members where user_id = auth.uid() and status = 'active' limit 1;
$$;

-- True when target is the caller or an active member of the caller's active group.
create or replace function public.can_view_user(target uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    target = auth.uid() or exists (
      select 1 from public.group_members a
      join public.group_members b on a.group_id = b.group_id
      where a.user_id = auth.uid() and a.status = 'active'
        and b.user_id = target and b.status = 'active'));
$$;

create or replace function public.is_group_member(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members
                 where group_id = gid and user_id = auth.uid() and status = 'active');
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.avatars enable row level security;
alter table public.cosmetics enable row level security;
alter table public.profiles enable row level security;
alter table public.study_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_invitations enable row level security;
alter table public.tracks enable row level security;
alter table public.topics enable row level security;
alter table public.topic_prerequisites enable row level security;
alter table public.learning_resources enable row level security;
alter table public.problems enable row level security;
alter table public.problem_topics enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_answer_keys enable row level security;
alter table public.app_config enable row level security;
alter table public.xp_rules enable row level security;
alter table public.problem_attempts enable row level security;
alter table public.topic_progress enable row level security;
alter table public.topic_checklist enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.xp_events enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.study_sessions enable row level security;
alter table public.revision_queue enable row level security;
alter table public.user_notes enable row level security;
alter table public.challenge_templates enable row level security;
alter table public.weekly_challenges enable row level security;
alter table public.challenge_progress enable row level security;
alter table public.mock_interviews enable row level security;

-- Public catalog (curriculum is not secret; anon may read it for the landing page).
create policy "catalog readable" on public.avatars for select to anon, authenticated using (true);
create policy "catalog readable" on public.cosmetics for select to anon, authenticated using (true);
create policy "catalog readable" on public.tracks for select to anon, authenticated using (true);
create policy "catalog readable" on public.topics for select to anon, authenticated using (true);
create policy "catalog readable" on public.topic_prerequisites for select to anon, authenticated using (true);
create policy "catalog readable" on public.learning_resources for select to anon, authenticated using (true);
create policy "catalog readable" on public.problems for select to anon, authenticated using (true);
create policy "catalog readable" on public.problem_topics for select to anon, authenticated using (true);
create policy "catalog readable" on public.achievements for select to anon, authenticated using (true);
create policy "catalog readable" on public.quiz_questions for select to authenticated using (true);
create policy "catalog readable" on public.app_config for select to authenticated using (true);
create policy "catalog readable" on public.xp_rules for select to authenticated using (true);
create policy "catalog readable" on public.challenge_templates for select to authenticated using (true);
-- quiz_answer_keys: no policies => no client access.

-- Profiles: visible to self and groupmates; editable by self (column grants below).
create policy "profiles visible to self and group" on public.profiles
  for select to authenticated using (public.can_view_user(id));
create policy "profiles self update" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Groups
create policy "groups visible to members" on public.study_groups
  for select to authenticated using (public.is_group_member(id));
create policy "owner renames group" on public.study_groups
  for update to authenticated using (owner_id = auth.uid() and public.is_group_member(id))
  with check (owner_id = auth.uid());
create policy "members visible to groupmates" on public.group_members
  for select to authenticated using (user_id = auth.uid() or public.is_group_member(group_id));
create policy "invitations visible to members" on public.group_invitations
  for select to authenticated using (public.is_group_member(group_id));

-- Personal activity: readable by self and groupmate, written only via RPCs.
create policy "visible to self and group" on public.problem_attempts for select to authenticated using (public.can_view_user(user_id));
create policy "visible to self and group" on public.topic_progress for select to authenticated using (public.can_view_user(user_id));
create policy "visible to self and group" on public.topic_checklist for select to authenticated using (public.can_view_user(user_id));
create policy "visible to self and group" on public.quiz_attempts for select to authenticated using (public.can_view_user(user_id));
create policy "visible to self and group" on public.xp_events for select to authenticated using (public.can_view_user(user_id));
create policy "visible to self and group" on public.user_achievements for select to authenticated using (public.can_view_user(user_id));
create policy "visible to self and group" on public.revision_queue for select to authenticated using (public.can_view_user(user_id));
create policy "visible to self and group" on public.challenge_progress for select to authenticated using (public.can_view_user(user_id));
create policy "visible to self and group" on public.mock_interviews for select to authenticated using (public.can_view_user(user_id));
-- Study sessions respect the "show study status" preference for the partner.
create policy "sessions visible to self and opted-in group" on public.study_sessions
  for select to authenticated using (
    user_id = auth.uid() or (
      public.can_view_user(user_id) and coalesce(
        (select (p.preferences ->> 'showStudyStatus')::boolean from public.profiles p where p.id = user_id), true)));

create policy "challenges visible to group" on public.weekly_challenges
  for select to authenticated using (public.is_group_member(group_id));

-- Notes: owners have full CRUD; group-visible notes are readable by the partner.
create policy "notes readable" on public.user_notes for select to authenticated
  using (user_id = auth.uid() or (visibility = 'group' and public.can_view_user(user_id)));
create policy "notes insert own" on public.user_notes for insert to authenticated with check (user_id = auth.uid());
create policy "notes update own" on public.user_notes for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notes delete own" on public.user_notes for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Grants: lock down writes, then open exactly what clients may change directly.
-- ---------------------------------------------------------------------------
revoke insert, update, delete on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
revoke select on public.quiz_answer_keys from anon, authenticated;
grant update (display_name, avatar_id, preferred_language, timezone, preferences, target_date) on public.profiles to authenticated;
grant update (name) on public.study_groups to authenticated;
grant insert, update, delete on public.user_notes to authenticated;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
-- Trigger functions live in public (the Supabase convention) so they fire for any role,
-- including supabase_auth_admin for the auth.users trigger. PostgREST never exposes trigger functions.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger user_notes_touch before update on public.user_notes
  for each row execute function public.touch_updated_at();

-- Create a profile row when Supabase Auth creates a user (Google/Apple sign-in).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 40))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Realtime (optional; the app stays correct without it)
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.xp_events, public.topic_progress,
      public.study_sessions, public.user_achievements;
  end if;
end $$;
