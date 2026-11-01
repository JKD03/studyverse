import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata = { title: "Setup required" };

export default function SetupPage() {
  return (
    <main id="main" className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="font-display text-4xl font-semibold">Almost there</h1>
      {isSupabaseConfigured ? (
        <p className="mt-4 text-ink-soft">Supabase is configured. <Link className="underline" href="/login">Continue to sign in</Link>.</p>
      ) : (
        <>
          <p className="mt-4 text-ink-soft">
            This deployment doesn&apos;t have Supabase credentials yet, so sign-in and saved progress are unavailable.
          </p>
          <ol className="mt-6 list-decimal space-y-2 pl-6 text-ink-soft">
            <li>Create a Supabase project and apply the migrations in <code>supabase/migrations</code>.</li>
            <li>Load the curriculum with <code>supabase/seed.sql</code>.</li>
            <li>Set <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> and <code>NEXT_PUBLIC_SITE_URL</code>.</li>
            <li>Enable the Google and Apple providers in Supabase Auth.</li>
          </ol>
          <p className="mt-6 text-sm text-muted">Full instructions are in <code>docs/DEPLOYMENT.md</code> in the repository.</p>
        </>
      )}
    </main>
  );
}
