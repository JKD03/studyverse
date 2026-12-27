# Studyverse

A cosy, competitive SDE-2 interview-preparation world for two partners: a dependency-aware curriculum, honest progress tracking,
spaced revision, mock interviews, evidence-based readiness and a friendly topic-by-topic rivalry — with ten pixel-art companion pets.

Built with Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Supabase (Postgres, Auth, Realtime) · React Three Fiber · Vercel.

> Studyverse helps you measure and improve your preparation. It does not predict or guarantee interview outcomes.

## Quick start

```bash
npm install
cp .env.example .env.local     # add your Supabase URL + publishable key
npm run dev                    # http://localhost:3000
```

Without Supabase credentials the public pages work and app routes redirect to `/setup`.
**To get a working, shared, online app follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** (Supabase project → migrations → seed →
Google OAuth → Vercel).

## What's inside

| | |
|---|---|
| **Curriculum** | 8 tracks, 113 topics with original notes (code tabs in C++/Java/Python), objectives, prerequisites, estimated time, completion and mastery criteria |
| **Roadmap** | A 12-week SDE-2 plan with your pets on the trail, Striver’s A2Z sheet with a set number of easy, medium and hard problems per section, and a shared study-time tracker |
| **Practice** | 1,297 curated problems, mostly LeetCode, grouped into foundation/core/pattern/timed/advanced/revision/extension sets, original hints, honest attempt logging |
| **Watch** | 234 YouTube lessons/playlists — Love Babbar first for DSA — each verified against YouTube on 2026-11-01 |
| **Test** | 1,138 questions (at least 10 per topic) in six formats: single choice, multi-select, numeric, short answer, ordering and rubric-reviewed written answers. Quick quiz, topic test, timed challenge, mastery, track, mixed interview and revision modes, all scored on the server with autosave, server-side deadlines, per-question spaced repetition and explained next steps. See [docs/ASSESSMENTS.md](docs/ASSESSMENTS.md) |
| **Revise** | Spaced-repetition queue, weak concepts, notes from earlier attempts |
| **Compete** | Topic leaders (mastery first), weekly vs. lifetime leaderboards, achievements, weekly solo + shared challenges, duo bonuses |
| **Together** | Private two-person groups via single-use hashed invite links, a shared study room with presence and server-timed focus sessions |
| **Readiness** | Mock interviews (DSA, system design, LLD, behavioural) with partner reviews and a transparent readiness report |
| **Characters** | Ten animated 2D companions that idle, walk, study, nap and react to real progress in a decoratable study corner; unlockable accessories, backdrops and decor |

## Documentation

- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Supabase, migrations, seed, environment variables, Vercel, updating safely
- [docs/AUTH.md](docs/AUTH.md) — Google configuration and the sign-in flow
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — routes, schema, security model, XP/mastery/revision/streak/readiness rules
- [docs/CONTENT.md](docs/CONTENT.md) — adding topics, problems and videos
- [docs/CHARACTERS.md](docs/CHARACTERS.md) — the pixel pets, their sprite sheets, routine and licence (CC BY 4.0, credit Frakassets)
- [docs/ASSESSMENTS.md](docs/ASSESSMENTS.md) — question bank formats, test modes, scoring integrity, spaced repetition and recommendations
- [docs/TESTING.md](docs/TESTING.md) — unit, database (PGlite) and E2E tests

## Scripts

| Script | Purpose |
|---|---|
| `dev` / `build` / `start` | Next.js |
| `check` | content validation + typecheck + lint + all Vitest tests |
| `test`, `test:db`, `test:e2e` | Vitest (unit + database), database only, Playwright |
| `seed:generate` / `seed:check` | compile/validate `content/` → `supabase/seed.sql` |
| `resources:verify` | re-verify YouTube links via oEmbed |
| `db:types` | generate Supabase types from a local stack |

## Implementation status

**Done and verified in this repository**

- [x] Next.js App Router app, strict TypeScript, production build passes; ESLint clean
- [x] Supabase schema with RLS on every table, column-level grants, private helper schema
- [x] All progress/scoring mutations as validated `SECURITY DEFINER` RPCs with deduplicated XP events
- [x] Google OAuth (PKCE) integration: login, callback, cancelled/provider errors, session refresh, expired-session recovery, sign-out, safe redirects
- [x] Onboarding (name, language, character, create/join group), secure invitations (hashed, single-use, expiring, revocable, max 2 members)
- [x] 26 required pages with working forms/filters/actions, loading, empty and error states
- [x] Completion vs. mastery state machine, spaced repetition, streaks with rest days, achievements, weekly challenges, duo bonuses
- [x] Readiness report with explained, evidence-based scoring
- [x] Shared study room (Realtime presence, server-timed sessions), partner live refresh
- [x] Light theme + token-based dark theme, reduced-motion support, keyboard/ARIA semantics, mobile layouts
- [x] Tests: 30 database integration tests on real Postgres (PGlite), 3 seed tests, 13 unit tests, 16 public E2E checks (desktop + mobile) — all passing

**Requires your accounts (not done here)**

- [ ] Create the Supabase project, push migrations and seed
- [ ] Create Google OAuth credentials and enable the Google provider in Supabase
- [ ] Push to a Git remote and deploy to Vercel with the documented environment variables
- [ ] Run the live two-device verification checklist in DEPLOYMENT.md
- [ ] Run the two-user Playwright suite against a local Supabase stack (needs Docker)

No deployment has been made and no OAuth provider has been configured by this codebase on your behalf.

## Known limitations

- LeetCode results are logged manually; there is no automatic LeetCode sync (no supported public API). The data model leaves room for an integration later.
- Assessment questions are fixed per topic, so retakes can be memorised; mastery therefore also requires independent solves and a later spaced review.
- Mock interview and checklist evidence is self-reported (partner reviews make mocks stronger evidence).
- The pets are the Frakassets Free Pets Pack (CC BY 4.0): keep the "Frakassets" credit visible. See [docs/CHARACTERS.md](docs/CHARACTERS.md).
- Groups are exactly two people in this version.
- Weekly boundaries use Monday 00:00 UTC; daily quests and streaks use each user's time zone.
