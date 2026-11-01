# Deploying Studyverse (Supabase + Vercel)

This guide takes you from an empty Supabase account to a public `https://<app>.vercel.app` URL with Google and Apple sign-in.
Budget about an hour (plus Apple's review of your developer account if you don't have one yet).

> Nothing in this repository contains real credentials. Every secret below is created by you and stored only in the
> Supabase dashboard, Vercel, or your local `.env.local` (which is git-ignored).

---

## 1. Create the Supabase project

1. Go to <https://supabase.com/dashboard> → **New project**. Choose a region close to both of you and a strong database password (store it in a password manager).
2. Wait for provisioning, then open **Project Settings → API** and note:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** (`sb_publishable_…`; older projects show the **anon** key) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - Do **not** copy the service-role / secret key anywhere in this app. Studyverse never needs it.
3. Note the **project ref** (the `xxxx` in `https://xxxx.supabase.co`).

## 2. Apply the database migrations

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push --dry-run   # review what will run
npx supabase db push
```

This creates every table, Row Level Security policy, SQL function (XP, revisions, invitations, quizzes, mocks) and the
Realtime publication entries. Migrations live in `supabase/migrations/` and are append-only — never edit one that has been applied; add a new file.

## 3. Load the curriculum (seed)

The seed is generated from `content/` and is **idempotent** (upserts), so you can re-run it to publish content updates.

```bash
npm run seed:generate                         # validates content and writes supabase/seed.sql
npx supabase db push --include-seed           # applies pending migrations and runs the seed
```

Alternative: `psql "<connection string from Project Settings → Database>" -f supabase/seed.sql`.
(The seed is ~760 KB; the dashboard SQL editor may time out — prefer the CLI or `psql`.)

Verify in **Table Editor**: `tracks` has 8 rows, `topics` 113, `problems` 344, `avatars` 10.

## 4. Configure authentication URLs

**Authentication → URL Configuration**

| Setting | Value |
|---|---|
| Site URL | `https://<your-app>.vercel.app` (update after step 7; use `http://localhost:3000` until then) |
| Redirect URLs | `http://localhost:3000/auth/callback` · `https://<your-app>.vercel.app/auth/callback` · optionally `https://*-<your-vercel-team>.vercel.app/auth/callback` for preview deployments |

**Authentication → Providers → Email**: turn off **Allow new users to sign up** (Studyverse is Google/Apple only).
**Authentication → Sign In / Providers → (account linking)**: optionally enable **manual linking** so users can link Google and Apple to one account from Settings. See [AUTH.md](./AUTH.md#account-linking).

## 5. Set up Google sign-in

Full detail in [AUTH.md → Google](./AUTH.md#google). Summary:

1. Google Cloud Console → create/select a project → **APIs & Services → OAuth consent screen**: External, app name "Studyverse", support email, scopes `openid`, `email`, `profile`. While in *Testing* status, add both of your Google accounts as test users (or publish the app).
2. **Credentials → Create credentials → OAuth client ID → Web application**
   - Authorised JavaScript origins: `http://localhost:3000`, `https://<your-app>.vercel.app`
   - Authorised redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
3. Copy the client ID and secret into Supabase **Authentication → Providers → Google** and enable it.

## 6. Set up Sign in with Apple

Full detail in [AUTH.md → Apple](./AUTH.md#apple). Requires an **Apple Developer Program** membership (currently US$99/year; individual or organisation).

1. Certificates, Identifiers & Profiles → **Identifiers → App ID** with *Sign in with Apple* enabled.
2. **Identifiers → Services ID** (e.g. `com.yourname.studyverse.web`) → enable *Sign in with Apple* → configure:
   - Domains: `<project-ref>.supabase.co`
   - Return URL: `https://<project-ref>.supabase.co/auth/v1/callback`
3. **Keys → +** → enable *Sign in with Apple* → download the `.p8` key (once only) and note the Key ID and your Team ID.
4. In Supabase **Authentication → Providers → Apple**: enable, set the **Services ID** as client ID, and generate the **secret key** (a signed JWT) from the `.p8`, Team ID and Key ID using Supabase's generator or `docs/AUTH.md`'s script. Apple client secrets expire after at most **6 months** — put a reminder in your calendar to rotate it.

## 7. Deploy to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket (see [Version control](#version-control)).
2. Vercel → **Add New → Project** → import the repo. Framework preset: **Next.js** (auto-detected). Build command `npm run build`, output default, Node 20+.
3. **Environment variables** (Production and Preview):

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable (or anon) key |
| `NEXT_PUBLIC_SITE_URL` | `https://<your-app>.vercel.app` (leave unset for Preview to use the preview URL) |

4. Deploy. When it finishes, copy the production URL back into Supabase **Site URL** and **Redirect URLs** (step 4) and Google's **Authorised JavaScript origins** (step 5), then redeploy if you changed `NEXT_PUBLIC_SITE_URL`.

## 8. Verify the live app

Work through this together — it's the real acceptance test:

- [ ] Landing page loads over HTTPS; `/login` shows only Google and Apple.
- [ ] Partner A signs in with Google → onboarding (name, language, character) → creates a group → copies the invite link.
- [ ] Partner B signs in with Apple (or Google) on a **different device** → onboarding → opens the invite link → joins.
- [ ] A third account opening the same link sees "already been used".
- [ ] A logs an attempt on any problem → XP toast; logging the same independent solve again awards no XP.
- [ ] B sees A's progress on **Compare** and **Leaderboard** (refresh or wait a moment for Realtime).
- [ ] Both sign out and back in on another browser → progress is still there.
- [ ] Cancel a Google sign-in midway → friendly "cancelled" message on `/login`.

## Local development

```bash
cp .env.example .env.local      # fill in the hosted project's URL + publishable key
npm install
npm run dev                     # http://localhost:3000
```

OAuth works locally against the hosted project as long as `http://localhost:3000/auth/callback` is in the Redirect URLs.
For a fully local stack (Docker required): `npx supabase start`, then use the printed local URL/key; set the `SUPABASE_AUTH_EXTERNAL_*` variables if you want Google/Apple locally, or use the E2E harness in [TESTING.md](./TESTING.md).

## Updating safely

1. Create a branch; make changes; run `npm run check` (content validation, types, lint, unit + database tests).
2. Schema change? Add a **new** migration file (`supabase migration new <name>`), keep it backward compatible with the running code (add columns nullable, backfill, then tighten in a later release).
3. Open a PR — Vercel builds a Preview deployment you can sign in to (if the preview redirect wildcard is configured).
4. Merge → Vercel deploys production. Then run `npx supabase db push` (and `--include-seed` if content changed).
   For destructive schema changes, deploy the code that no longer uses the old column first, then drop it in a later migration.
5. After content changes, re-verify video links: `npm run resources:verify`.

## Version control

```bash
git init -b main
git add -A
git commit -m "Initial Studyverse"
git remote add origin git@github.com:<you>/studyverse.git
git push -u origin main
```

`.env*` files are git-ignored (except `.env.example`). Never commit keys.

## Custom domain (later)

Vercel → Project → Domains. Then update Supabase Site URL/Redirect URLs, Google origins, and `NEXT_PUBLIC_SITE_URL`. Apple's Services ID doesn't change (it points at Supabase).
