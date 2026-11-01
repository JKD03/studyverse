# Authentication

Studyverse uses **Supabase Auth** with the OAuth 2.0 authorization-code flow + PKCE, via `@supabase/ssr` for the Next.js App Router.
There is no password sign-up or sign-in UI.

## Flow

```text
/login  ── signInWithOAuth({ provider, redirectTo: <site>/auth/callback?next=… }) ──▶ Google / Apple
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

## Apple

Requirements: an **Apple Developer Program** membership (US$99/year at the time of writing; organisation accounts also need a D-U-N-S number).
Apple only allows HTTPS domains — fine here, because Apple redirects to Supabase's HTTPS callback, not to your app directly.

1. <https://developer.apple.com/account/resources/identifiers> → **+ → App IDs → App** → description "Studyverse", bundle ID e.g. `com.yourname.studyverse` → enable **Sign in with Apple** → register.
2. **+ → Services IDs** → identifier e.g. `com.yourname.studyverse.web` (this is the OAuth **client ID**) → register → open it → enable **Sign in with Apple** → **Configure**:
   - Primary App ID: the App ID from step 1
   - Domains and Subdomains: `<project-ref>.supabase.co`
   - Return URLs: `https://<project-ref>.supabase.co/auth/v1/callback`
3. **Keys → +** → name "Studyverse Sign in with Apple" → enable **Sign in with Apple** → configure with the App ID → register → **download the `.p8` file** (only possible once) and note the **Key ID**. Your **Team ID** is in the top-right of the developer portal.
4. Generate the client secret (a JWT signed with the `.p8`, valid ≤ 6 months). Supabase's Apple provider page links to a generator; or run locally:

   ```bash
   node -e '
   const fs=require("fs"),c=require("crypto");
   const [teamId,keyId,clientId,p8]=process.argv.slice(1);
   const b=o=>Buffer.from(JSON.stringify(o)).toString("base64url");
   const now=Math.floor(Date.now()/1000);
   const data=b({alg:"ES256",kid:keyId})+"."+b({iss:teamId,iat:now,exp:now+180*86400,aud:"https://appleid.apple.com",sub:clientId});
   const sig=c.sign("sha256",Buffer.from(data),{key:fs.readFileSync(p8),dsaEncoding:"ieee-p1363"}).toString("base64url");
   console.log(data+"."+sig)' TEAMID KEYID com.yourname.studyverse.web ./AuthKey_KEYID.p8
   ```

5. Supabase → **Authentication → Providers → Apple** → enable → **Client IDs**: your Services ID → **Secret Key**: the JWT → Save.
6. **Rotate the secret before it expires** (calendar reminder at ~5 months). Store the `.p8` in a password manager, never in git.

Testing notes: Apple shows the name only on the very first authorisation; users may choose "Hide My Email", giving a unique
`@privaterelay.appleid.com` address. Studyverse only uses the email inside Supabase Auth and never shows it to your partner.

## Account linking

Signing in with Google and later with Apple can create two separate accounts — for example when Apple's "Hide My Email" relay is used.
Studyverse never merges accounts silently:

- Supabase automatically links identities **only when both providers return the same verified email**.
- Otherwise, users can link explicitly from **Settings → Sign-in methods** (`supabase.auth.linkIdentity`). Linking requires completing the second provider's OAuth flow **while signed in**, proving control of both identities. Enable *manual linking* in Supabase Auth settings for this to work; without it the button explains that linking is disabled.

## Local CLI stack

`supabase/config.toml` enables Google and Apple using `env(SUPABASE_AUTH_EXTERNAL_*)` variables and disables email sign-ups.
Add the local callback `http://127.0.0.1:54321/auth/v1/callback` to your Google client if you want Google locally.

## What we deliberately did *not* do

- No password registration UI. (The local E2E harness signs throwaway users in through the Supabase admin API against a local stack only.)
- No service-role key in the app or in Vercel.
- No claims that providers are configured — you must complete the steps above with your own accounts.
