# Architecture

## Stack

Next.js 16 (App Router, Turbopack, `proxy.ts`) · React 19 · TypeScript strict · Tailwind CSS v4 · Supabase (Postgres, Auth, Realtime) ·
React Three Fiber (lazy) · Vitest + PGlite (database tests) · Playwright (E2E) · Vercel.

Cache Components are intentionally **off**: nearly every page is per-user and request-time. Public catalog data (tracks, topics,
problems, resources, notes) is cached across users with `unstable_cache` and a 1-hour revalidate (`src/lib/data/curriculum.ts`).

## Layout

```text
content/                 Curriculum source of truth (TS metadata + Markdown notes) → seed
scripts/                 generate-seed.ts (validates + compiles content), verify-resources.ts (YouTube oEmbed check)
supabase/migrations/     001 schema + RLS · 002 functions (all scoring logic)
supabase/seed.sql        GENERATED — do not edit by hand
src/proxy.ts             Session refresh + optimistic auth redirects
src/lib/                 Domain logic (xp, readiness, recommendations, leaders), data access layer, Supabase clients
src/app/actions/         Server actions: validate with zod → call a Postgres RPC
src/app/(app)/           Authenticated app (layout enforces onboarding)
src/components/          UI primitives + Liquid Glass (ui/glass.tsx), characters, avatars (pixel pets + study corner), markdown + code tabs
src/lib/avatars/         Companion voices and the event bus; sprite data in src/lib/pet-sprites.ts (see docs/CHARACTERS.md)
tests/db/                Migrations + RLS + RPCs against real Postgres (PGlite)
tests/e2e/               Playwright: public suite + two-user suite
```

## Routes (26 required pages)

| # | Page | Route |
|---|---|---|
| 1 | Landing | `/` |
| 2 | Login (Google) | `/login` |
| 3 | OAuth callback | `/auth/callback` |
| 4 | Onboarding | `/onboarding` |
| 5 | Create/join group | `/onboarding` (group step), `/join/[token]` |
| 6 | Dashboard | `/dashboard` |
| 7 | Roadmap | `/roadmap` (12-week plan), `/roadmap/a2z` (Striver’s sheet), `/roadmap/topics` (every topic) |
| 8 | Track overview | `/tracks/[trackId]` |
| 9 | Topic learning page | `/topics/[topicId]` |
| 10 | Reading viewer | `/topics/[topicId]/read` |
| 11 | Video resources | `/topics/[topicId]/watch`, `/videos` |
| 12 | LeetCode library | `/problems` |
| 13 | Attempt + notes | `/problems/[problemId]` |
| 14 | Topic comparison | `/compare`, `/topics/[topicId]/compete` |
| 15 | Leaderboard | `/leaderboard` |
| 16 | Weekly challenges | `/challenges` |
| 17 | Avatar selection | `/characters` |
| 18 | Avatar customisation | `/characters/customize` |
| 19 | Study room | `/study-room` |
| 20 | Revision queue | `/revision`, `/topics/[topicId]/revise` |
| 21 | Weak-topic analytics | `/analytics` |
| 22 | Achievements | `/achievements` |
| 23 | Study history | `/history` |
| 24 | Profile & settings | `/settings` |
| 25 | Mock interview | `/mock-interview`, `/mock-interview/[mockId]` |
| 26 | Readiness report | `/readiness` |

Plus `/topics/[topicId]/practice`, `/test`, `/more` (mobile), `/privacy`, `/setup`.

## Data model

All tables have RLS enabled. See `supabase/migrations/20261101000001_schema.sql`.

- **Identity & groups**: `profiles` (1:1 `auth.users`), `study_groups`, `group_members` (unique *active* membership per user; max 2 active per group enforced in `accept_invitation` under a row lock), `group_invitations` (SHA-256 **hash** of a 256-bit token, single-use, 72 h expiry, revocable).
- **Catalog** (public read): `tracks`, `topics`, `topic_prerequisites`, `learning_resources`, `problems`, `problem_topics`, `quiz_questions`, `quiz_answer_keys` (**no client access**), `avatars`, `cosmetics`, `achievements`, `challenge_templates`, `xp_rules`, `app_config`, `roadmap_items` (what can be ticked by hand).
- **Activity** (readable by self + groupmate, **written only via RPC**): `problem_attempts`, `topic_progress`, `topic_checklist`, `quiz_attempts`, `xp_events`, `user_achievements`, `study_sessions`, `revision_queue`, `weekly_challenges`, `challenge_progress`, `mock_interviews`, `roadmap_ticks`, `study_time_entries` (hidden from the partner while study status is off, like sessions).
- **Notes**: `user_notes` — direct CRUD by owner; `visibility = 'group'` notes are readable by the partner.

### Security model

1. `revoke insert, update, delete on all tables` from `anon`/`authenticated`; then grant back only: profile display fields (column-level), group name, and notes.
2. Every mutation that affects progress is a `SECURITY DEFINER` function that reads `auth.uid()` — the client never supplies a user id.
3. Internal helpers live in schema `private` (not exposed by the API; execute revoked).
4. Abuse guards: attempts/hour, quizzes/topic/day, session minimum length, daily session XP cap — all configurable in `app_config`.
5. Study-session visibility honours the "share my status" preference in the RLS policy itself.

## Scoring rules

XP values live in `xp_rules` (editable). Every award is an `xp_events` row with a **`(user_id, dedupe_key)` unique constraint**, so replays never pay twice.

| Event | Default XP | Dedupe key |
|---|---|---|
| First independent solve (easy/medium/hard) | 10 / 20 / 40 | `solve:<problem>` |
| First assisted solve (hints or solution viewed) | 4 / 8 / 15 | `assisted:<problem>` |
| On-time successful revision | 15 | `revision:<revision id>` |
| Notes read | 5 | `notes_read:<topic>` |
| Quiz pass / perfect / personal best (+20 pts) | 25 / 10 / 10 | `quiz_pass:<topic>` … |
| Topic completed / mastered | 50 / 100 | `topic_complete:<topic>` … |
| Both partners completed a topic | 30 each | `duo_topic:<topic>` |
| Focus session ≥ 20 server-timed minutes | 10 + 5 per 25 min (max 40), 4/day | `session:<id>` |
| Mock completed (≥ 15 min) / partner review | 30 / 10 | `mock:<id>` / `mock_review:<id>` |
| Challenge / achievement | as defined | `challenge:<id>` / `achievement:<id>` |

Levels: level *n* starts at `50·n·(n−1)` XP (100, 300, 600, 1000 …) — same formula in SQL and `src/lib/xp.ts`.

### Completion vs. mastery

`private.recompute_topic` derives the state from evidence after every relevant event:

- **Not started → Learning**: notes read or a checklist step done.
- **Practicing**: any attempt or assessment.
- **Completed**: notes read **and** assessment ≥ 65% **and** ≥ 60% of core problems solved (hints allowed) **and/or** checklist done — per-topic `completion_requirements` JSON.
- **Mastered**: completed **and** assessment ≥ 80% **and** ≥ 70% of core problems solved *independently* **and** ≥ 1 successful spaced revision — per-topic `mastery_requirements`.
- Milestones are kept once earned. `mastery_score` (0–100) = notes 10 + assessment 25 + practice 25 + independence 25 + revisions 15.

### Spaced repetition

Intervals `[1, 3, 7, 16, 35]` days (`app_config.srs_intervals`). Failed → step 0 (1 day); hinted → step 1 (3 days); independent → step 2 (7 days).
A due review solved independently advances a step (XP if on time); a failure resets to step 0. Completing a topic schedules a whole-topic
review that is answered by retaking the assessment.

### Streaks

Days with any XP event or attempt, in the user's time zone. One missed "rest day" per 7 days doesn't break a streak (rest days don't count towards length).
Revision streaks count days with a successful review. Implemented once in SQL (`private.streak_from_days`) and tested.

### Leaders

- **Topic leader**: learning state → mastery score → independent solves → XP (ties → no leader). `src/lib/leaders.ts`.
- **Weekly leader**: XP since Monday 00:00 UTC. **Lifetime leader**: all XP. Weekly views filter by date; nothing is ever reset or deleted.

### Readiness

`src/lib/readiness.ts`: per track, a weighted average of *available* evidence — completion 15, mastery 20, assessments 15,
independent solves 15, retention 15 (≥ 3 reviews), timed mocks 20 (partner score preferred, last three). Missing evidence lowers
**confidence** rather than scoring zero. Overall weights: DSA 30, HLD 20, LLD 12, Interview 12, DB 8, CS 8, SWE 5, Projects 5.
The UI states plainly that this is not a hiring prediction.

## Roadmap

`content/roadmap-plan.ts` and `content/striver-sheet.ts` hold the plan and the sheet; `src/lib/roadmap.ts` combines them with one
person's progress. Nothing about completion is stored:

- **Problems** count once solved through the usual `log_attempt`, so they earn normal XP. They join the library as `extension`
  problems, which leaves topic completion and mastery unchanged. Mock interviews never pick takeUforward problems.
- **Sheet sections** complete when each level's required number is met. Extra solves at one level don't stand in for another.
- **Lessons and non-problem tasks** are ticked with `set_roadmap_tick` and earn no XP.
- **Start date** is `preferences.planStart`, one per person.
- **Study time** is completed focus sessions plus `study_time_entries`. `adjust_study_time` accepts days in the current week up to
  today and earns no XP. The tracker's timer is an ordinary focus session of up to three hours, so the usual session XP applies.

## Realtime

`xp_events`, `topic_progress`, `study_sessions`, `study_time_entries`, `user_achievements` are in the `supabase_realtime` publication. The app subscribes to the
partner's changes and calls `router.refresh()` (debounced); the study room uses a Presence channel per group. Realtime is an enhancement only —
every page renders correct data from Postgres on load.

## Performance & accessibility

- Companions are layered SVG animated on one shared `requestAnimationFrame` loop that writes attributes directly (no React renders per frame); it pauses off-screen and in hidden tabs and drops to 10 fps with reduced motion. No WebGL or animation library ships.
- Fonts via `next/font` (self-hosted, swap). No images besides inline SVG.
- Semantic landmarks, skip link, labelled forms, `aria-current` navigation, focus-visible rings, role/aria on custom controls,
  reduced-motion support (OS setting and in-app toggle), light theme by default with a consistent token-based dark theme.
