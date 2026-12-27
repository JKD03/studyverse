# Testing

| Command | What it covers |
|---|---|
| `npm run seed:check` | Content validation: unique ids, prerequisite DAG (no cycles), notes present and non-trivial, quiz answers in range, HTTPS resources |
| `npm run typecheck` | Route type generation + strict TypeScript |
| `npm run lint` | ESLint (Next core-web-vitals + React Compiler rules) |
| `npm test` | Vitest: unit tests (`src/lib/*.test.ts`) and database tests (`tests/db`) |
| `npm run test:e2e` | Playwright (starts `npm run start`; run `npm run build` first) |
| `npm run resources:verify` | Re-checks every YouTube link/channel against YouTube's oEmbed endpoint |
| `npm run check` | All of the above except E2E |

## Database tests (no Docker needed)

`tests/db/harness.ts` boots **PGlite** (Postgres compiled to WebAssembly) in-process, adds a minimal stand-in for Supabase's
`auth` schema and roles, applies the **real migrations**, and runs queries *as* specific users with RLS enforced. Covered:

- Profiles/onboarding steps; protected columns can't be written directly; locked cosmetics rejected.
- Groups: exactly two members, invitation token stored only as a hash, reused/invalid/revoked/expired invitations rejected,
  non-members can't see groups/profiles/activity, leaving transfers ownership.
- Direct inserts into scoring tables, reading answer keys, and calling private functions are all denied.
- XP: once per problem, assisted vs. independent, viewed-solution handling, rate limiting, achievement dedupe.
- Spaced repetition scheduling, on-time review XP, failure reset, can't complete someone else's review.
- Quiz grading on the server, pass XP once, completion vs. mastery transitions, checklist topics, duo bonus for both partners.
- Focus sessions timed by the server clock (capped), short sessions abandoned, status hidden when sharing is off.
- Streak grace rules; weekly vs. lifetime leaderboards; topic standings; shared challenge claiming once.
- Mock interviews: scoring, rubric validation, partner review permissions.
- Roadmap ticks and study time: only known items, only this week, sharing rules, no direct writes (`tests/db/roadmap.test.ts`).
- The full generated seed loads, is idempotent, and supports the learning flow.

## End-to-end tests

- **public** (desktop + mobile): landing, Google-only login, friendly OAuth error messages, protected-route redirects,
  callback error handling, privacy page, 404, no horizontal overflow at 375 px. Runs anywhere.
- **fixtures** (`tests/e2e/fixtures.public.spec.ts`, runs in both public projects): the signed-in dashboard and theme picker
  rendered with **sample data** through the real components and the real competition builder (`src/app/e2e`). Covers the
  battle (gap = difference of scores, ranks), weekly vs. all-time, empty and solo states, theme switching and persistence,
  the companion's random actions and visibility, responsive navigation (tab bar / rail / sidebar, collapse remembered),
  the 21:9 right rail, and no horizontal overflow at 390, 430, 768, 1366, 1920, 2560 and 3440 px wide. Screenshots land in
  `test-results/screens/`. The `/e2e/*` routes return 404 unless the server runs with `E2E_FIXTURES=1`, and the tests skip
  themselves otherwise:

  `tests/e2e/roadmap.public.spec.ts` does the same for the plan and the A2Z sheet (`/e2e/roadmap`, `/e2e/roadmap?state=new`, `/e2e/a2z`).

```bash
E2E_FIXTURES=1 npm run build
E2E_FIXTURES=1 npx next start -p 3100
E2E_BASE_URL=http://localhost:3100 npx playwright test --project=public --project=public-mobile
```

  Never set `E2E_FIXTURES` in production.
- **two-users** (opt-in): onboarding → create group → invite → partner joins → third user rejected → independent solve XP
  awarded once → partner sees progress → non-member isolation. Needs a **local** Supabase stack:

```bash
npx supabase start                         # requires Docker
npx supabase db reset                      # applies migrations + seed
# .env.local → local API URL + publishable/anon key printed by `supabase start`
npm run build
E2E_SUPABASE_SERVICE_ROLE_KEY=<local service_role key> npm run test:e2e
```

The global setup refuses to run against non-local URLs. It creates throwaway users through the admin API and serialises their
sessions with `@supabase/ssr`, so no OAuth provider is needed for automated tests. The service-role key is used only by the test
process and is never part of the app.

## Manual checks before a release

Follow the "Verify the live app" checklist in [DEPLOYMENT.md](./DEPLOYMENT.md#8-verify-the-live-app), plus:
all three themes (Ocean, Rose, Midnight), reduced-motion toggle, Glass (Clear/Solid) and Motion (Always on), animated companion toggle off/on, keyboard-only navigation through login → dashboard → a topic quiz.
