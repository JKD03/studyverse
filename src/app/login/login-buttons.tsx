"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { cn } from "@/components/ui/primitives";

type Provider = "google";

export function LoginButtons({ next }: { next: string }) {
  const [pending, setPending] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signIn(provider: Provider) {
    setError(null);
    if (!isSupabaseConfigured) {
      setError("Sign-in isn't set up yet: add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local and restart the dev server.");
      return;
    }
    setPending(provider);
    const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || window.location.origin;
    const { error } = await createClient().auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${base}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    // On success the browser navigates away; we only get here on failure.
    if (error) {
      setPending(null);
      setError(error.message.includes("provider is not enabled")
        ? "Google sign-in isn't configured for this project yet."
        : "Couldn't start sign-in. Check your connection and try again.");
    }
  }

  return (
    <div className="mt-8 flex flex-col gap-3">
      {/* Google brand guidelines: white button, Google "G", "Continue with Google". */}
      <button type="button" onClick={() => signIn("google")} disabled={pending !== null}
        className={cn("flex h-13 items-center justify-center gap-3 rounded-full border border-[#dadce0] bg-white px-5 font-semibold text-[#1f1f1f] shadow-soft transition-[background-color,transform] duration-(--dur-fast) hover:bg-[#f8f9fa] active:scale-[0.97] disabled:opacity-60")}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
        {pending === "google" ? "Opening Google…" : "Continue with Google"}
      </button>

      {error && (
        <div role="alert" className="tile tone-coral rounded-2xl px-4 py-3 text-sm font-medium text-coral-700 dark:text-coral-100">
          {error} <button type="button" className="underline" onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}
    </div>
  );
}
