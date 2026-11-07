# Authentication

Studyverse uses **Supabase Auth** with the OAuth 2.0 authorization-code flow + PKCE, via `@supabase/ssr` for the Next.js App Router.
There is no password sign-up or sign-in UI.

## Flow

```text
/login  ── signInWithOAuth({ provider: "google", redirectTo: <site>/auth/callback?next=… }) ──▶ Google
   ▲                                                                                     │
   │                                                       Supabase /auth/v1/callback ◀──┘
   │                                                                │ (code)
   └── error? (cancelled → ?error=cancelled) ◀── /auth/callback ◀───┘
                                                   exchangeCodeForSession(code) → sets HttpOnly session cookies
                                                   new user → /onboarding · returning user → safe `next` path
```

| Piece | File |
|---|---|
| Buttons + start of OAuth | `src/app/login/login-buttons.tsx` |
| Callback (code exchange, cancel/provider errors, open-redirect protection) | `src/app/auth/callback/route.ts`, `src/lib/safe-redirect.ts` |
| Session refresh on every navigation + optimistic redirects | `src/proxy.ts` (Next 16's renamed middleware) |
| Verified identity for server code (`getClaims()` verifies the JWT) | `src/lib/data/session.ts` |
| Sign-out | server action `signOut` in `src/app/actions/activity.ts` and `POST /auth/signout` |
| Profile creation on first sign-in | trigger `public.handle_new_user` (migration 1) |

**Expired sessions**: the proxy refreshes tokens; if the refresh token is gone, protected routes redirect to
`/login?next=<path>&error=session_expired`, and the user returns to where they were after signing in.

**Authorization never trusts the client**: every RPC derives the user from `auth.uid()`; Row Level Security restricts reads
to yourself and your active groupmate; scoring tables have no client write grants at all.

## Google

1. <https://console.cloud.google.com> → select or create a project.
2. **APIs & Services → OAuth consent screen**
   - User type: External · App name: Studyverse · support + developer emails.
   - Scopes: `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`.
   - Publishing status *Testing* is fine for two people: add both Google accounts under **Test users**. (Publish later if needed; basic scopes don't require verification.)
3. **Credentials → Create credentials → OAuth client ID** → *Web application*.
   - **Authorised JavaScript origins**: `http://localhost:3000`, `https://<your-app>.vercel.app` (and your custom domain later).
   - **Authorised redirect URIs**: `https://<project-ref>.supabase.co/auth/v1/callback`
     (for the local CLI stack also `http://127.0.0.1:54321/auth/v1/callback`).
4. Supabase dashboard → **Authentication → Providers → Google** → enable → paste Client ID and Client Secret → Save.
5. Make sure **Authentication → URL Configuration → Redirect URLs** contains each `…/auth/callback` URL you'll use.

## Account linking

Studyverse signs in with **Google only**, so there is nothing to link: each person has one Google identity and one account.
Settings → *Sign-in method* shows whether your Google account is connected.

## Local CLI stack

`supabase/config.toml` enables Google using `env(SUPABASE_AUTH_EXTERNAL_GOOGLE_*)` variables, keeps Apple disabled and disables email sign-ups.
Add the local callback `http://127.0.0.1:54321/auth/v1/callback` to your Google client if you want Google locally.

## What we deliberately did *not* do

- No password registration UI. (The local E2E harness signs throwaway users in through the Supabase admin API against a local stack only.)
- No service-role key in the app or in Vercel.
- No claims that providers are configured — you must complete the steps above with your own accounts.
