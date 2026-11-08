-- Study marks: highlights (with optional notes) made while reading a topic's notes, and videos
-- saved (with optional notes and a timestamp) while watching. Collected per topic in the notebook.
-- Additive only: no existing table changes. Personal study material, so visible only to its owner.

create table public.study_marks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  topic_id text not null references public.topics (id) on delete cascade,
  kind text not null check (kind in ('highlight', 'video')),
  -- Highlights: the selected text plus a little context either side, so it can be found again
  -- even if the notes are edited; offsets are a fast first guess.
  quote text check (char_length(quote) between 1 and 2000),
  prefix text check (char_length(prefix) <= 64),
  suffix text check (char_length(suffix) <= 64),
  start_offset int check (start_offset >= 0),
  color text not null default 'yellow' check (color in ('yellow', 'pink', 'blue', 'green')),
  -- Videos: which curated resource, and where in it.
  resource_id text references public.learning_resources (id) on delete cascade,
  timestamp_seconds int check (timestamp_seconds between 0 and 86400),
  note text check (char_length(note) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind = 'highlight' and quote is not null) or (kind = 'video' and resource_id is not null))
);
create index study_marks_user_topic on public.study_marks (user_id, topic_id, created_at);

alter table public.study_marks enable row level security;
create policy "marks visible to owner" on public.study_marks for select to authenticated using (user_id = auth.uid());
create policy "marks insert own" on public.study_marks for insert to authenticated with check (user_id = auth.uid());
create policy "marks update own" on public.study_marks for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "marks delete own" on public.study_marks for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.study_marks to authenticated;

create trigger study_marks_touch before update on public.study_marks
  for each row execute function public.touch_updated_at();
