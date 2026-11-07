import Link from "next/link";
import { CharacterSvg } from "@/components/characters/character-svg";
import { safeNextPath } from "@/lib/safe-redirect";
import { LoginButtons } from "./login-buttons";

export const metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  cancelled: "Sign-in was cancelled. No worries — try again whenever you're ready.",
  provider_error: "The sign-in provider returned an error. Please try again.",
  missing_code: "The sign-in link was incomplete. Please try again.",
  exchange_failed: "We couldn't complete sign-in. Please try again.",
  link_expired: "That sign-in attempt expired. Please start again.",
  session_expired: "Your session expired. Please sign in again to continue.",
  profile_missing: "We couldn't load your profile. Please sign in again.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = safeNextPath(typeof sp.next === "string" ? sp.next : null);
  const error = typeof sp.error === "string" ? ERRORS[sp.error] ?? ERRORS.provider_error : null;
  const signedOut = sp.signed_out === "1";

  return (
    <main id="main" className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-primary-100 via-secondary-100 to-sky-100 p-12 lg:flex lg:flex-col lg:justify-between dark:from-primary-700/20 dark:via-secondary-700/20 dark:to-sky-700/20">
        <Link href="/" className="font-display text-title-2 font-semibold text-ink">Studyverse</Link>
        <div className="relative">
          <div className="flex items-end gap-2">
            <CharacterSvg id="bunny" size={150} mood="happy" accessory="headphones" animated />
            <CharacterSvg id="hamster_brown" size={110} mood="focus" accessory="glasses" />
            <CharacterSvg id="cat" size={130} mood="idle" accessory="scarf" animated />
          </div>
          <p className="mt-8 max-w-md font-display text-title-1 leading-snug text-ink">
            &ldquo;Two of us, one roadmap, a little friendly rivalry.&rdquo;
          </p>
        </div>
        <p className="text-sm text-ink-soft">Curriculum · practice · revision · mocks · a shared study room</p>
      </section>

      <section className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 lg:hidden"><CharacterSvg id="bunny" size={84} mood="happy" animated /></div>
          <h1 className="font-display text-4xl font-semibold leading-tight text-ink">Your little study universe awaits.</h1>
          <p className="mt-3 text-muted">
            Prepare for SDE-2 interviews together: a full curriculum, honest progress tracking, spaced revision and a partner to race.
          </p>

          {error && <p role="alert" className="mt-6 rounded-2xl border border-coral-100 bg-coral-100/60 px-4 py-3 text-sm font-semibold text-coral-500">{error}</p>}
          {signedOut && !error && <p role="status" className="mt-6 rounded-2xl bg-mint-100 px-4 py-3 text-sm font-semibold text-mint-700">You&apos;ve signed out. See you soon!</p>}

          <LoginButtons next={next} />

          <p className="mt-8 text-xs leading-relaxed text-muted">
            We use Google only to sign you in. We store your display name, email (from your provider), and study activity
            to run Studyverse; your partner sees your progress, never your email. See our <Link href="/privacy" className="underline">privacy notice</Link>.
          </p>
        </div>
      </section>
    </main>
  );
}
