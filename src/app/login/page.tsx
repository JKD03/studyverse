import Link from "next/link";
import { PlayfulPet } from "@/components/characters/playful-pet";
import { Orbs } from "@/components/ui/orbs";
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
    <main id="main" className="flex min-h-dvh flex-col items-center px-4 py-6">
      <Orbs />
      <Link href="/" className="font-display text-title-3 font-semibold text-ink">Studyverse</Link>

      <div className="my-auto w-full max-w-[27rem] py-10">
        {/* The companions perch on the top edge of the glass. */}
        <div className="relative z-10 -mb-4 flex items-end justify-center gap-1">
          <PlayfulPet id="hedgehog" size={84} mood="focus" accessory="glasses" />
          <PlayfulPet id="bunny" size={112} mood="happy" accessory="headphones" />
          <PlayfulPet id="cat" size={92} mood="idle" accessory="scarf" />
        </div>
        <section className="glass-strong rounded-[var(--radius-hero)] px-6 pb-8 pt-11 text-center sm:px-9">
          <h1 className="text-balance font-display text-title-1 font-semibold text-ink">Your little study universe awaits.</h1>
          <p className="mt-3 text-pretty text-callout leading-relaxed text-ink-soft">
            Prepare for SDE-2 interviews together: a full curriculum, honest progress tracking, spaced revision and a partner to race.
          </p>

          {error && <p role="alert" className="tile tone-coral mt-6 rounded-2xl px-4 py-3 text-footnote font-medium text-coral-700 dark:text-coral-100">{error}</p>}
          {signedOut && !error && <p role="status" className="tile tone-mint mt-6 rounded-2xl px-4 py-3 text-footnote font-medium text-mint-700 dark:text-mint-100">You&apos;ve signed out. See you soon!</p>}

          <LoginButtons next={next} />

          <p className="mt-7 text-pretty text-caption leading-relaxed text-muted">
            We use Google only to sign you in. We store your display name, email (from your provider), and study activity
            to run Studyverse; your partner sees your progress, never your email. See our <Link href="/privacy" className="underline">privacy notice</Link>.
          </p>
        </section>
      </div>
    </main>
  );
}
