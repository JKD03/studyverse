-- Retain the original solve and notes for history. All existing solve counts and
-- the generated independent flag read result. XP stays deduplicated by problem.
alter type public.attempt_result add value if not exists 'unmarked';
alter table public.problem_attempts add column unmarked_from public.attempt_result;
alter table public.problem_attempts add constraint unmarked_solve_only check (
  (result::text = 'unmarked') = (unmarked_from is not null)
  and (unmarked_from is null or unmarked_from in ('solved', 'solved_with_hints'))
);

create function public.unmark_problem(p_problem text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := private.uid();
  v_topic text;
begin
  update public.problem_attempts set unmarked_from = result, result = 'unmarked'
  where user_id = v_user and problem_id = p_problem and result in ('solved', 'solved_with_hints');
  if not found then return; end if;
  for v_topic in select topic_id from public.problem_topics where problem_id = p_problem order by topic_id loop
    perform private.recompute_topic(v_user, v_topic);
  end loop;
end $$;

-- One pending delivery per partner. The client never chooses the recipient.
create table private.battle_pranks (
  recipient uuid primary key references public.profiles(id) on delete cascade,
  sender uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('duck', 'cat', 'frog', 'turtle', 'bunny')),
  delivery_id uuid not null default gen_random_uuid(),
  claimed_until timestamptz
);

create function public.send_battle_prank(p_kind text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := private.uid();
  v_partner uuid := private.groupmate(v_user);
  v_week timestamptz := date_trunc('week', now() at time zone 'UTC') at time zone 'UTC';
  v_lead bigint;
begin
  if p_kind is null or p_kind not in ('duck', 'cat', 'frog', 'turtle', 'bunny') then
    raise exception 'invalid_prank';
  end if;
  if v_partner is null then raise exception 'lead_required'; end if;
  -- Match COMPETITIVE_EVENTS and the UTC week in src/lib/competition.ts.
  select sum(case when user_id = v_user then points else -points end) into v_lead
  from public.xp_events
  where user_id in (v_user, v_partner) and created_at >= v_week and created_at < v_week + interval '168 hours'
    and event_type in (
      'solve_easy', 'solve_medium', 'solve_hard', 'assisted_easy', 'assisted_medium', 'assisted_hard',
      'revision_success', 'quiz_pass', 'quiz_perfect', 'personal_best', 'mastery_test', 'track_test',
      'mixed_test', 'question_review', 'mock_complete', 'mock_review'
    );
  if coalesce(v_lead, 0) <= 0 then raise exception 'lead_required'; end if;
  insert into private.battle_pranks as pending (recipient, sender, kind)
  values (v_partner, v_user, p_kind)
  on conflict (recipient) do update set sender = excluded.sender, kind = excluded.kind,
    delivery_id = excluded.delivery_id, claimed_until = null
    where pending.sender <> excluded.sender;
  if not found then raise exception 'prank_pending'; end if;
end $$;

-- A short lease prevents two tabs playing the same scene. An interrupted load can retry.
create function public.claim_battle_prank()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := private.uid();
  v_scene jsonb;
begin
  update private.battle_pranks set claimed_until = now() + interval '30 seconds'
  where recipient = v_user and sender = private.groupmate(v_user)
    and (claimed_until is null or claimed_until <= now())
  returning jsonb_build_object('id', delivery_id, 'kind', kind) into v_scene;
  return v_scene;
end $$;

create function public.finish_battle_prank(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from private.battle_pranks where recipient = private.uid() and delivery_id = p_id;
end $$;

revoke execute on function public.unmark_problem(text), public.send_battle_prank(text),
  public.claim_battle_prank(), public.finish_battle_prank(uuid) from public, anon;
grant execute on function public.unmark_problem(text), public.send_battle_prank(text),
  public.claim_battle_prank(), public.finish_battle_prank(uuid) to authenticated;
