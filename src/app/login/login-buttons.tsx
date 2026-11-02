"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { cn } from "@/components/ui/primitives";

type Provider = "google" | "apple";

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
        scopes: provider === "apple" ? "name email" : undefined,
      },
    });
    // On success the browser navigates away; we only get here on failure.
    if (error) {
      setPending(null);
      setError(error.message.includes("provider is not enabled")
        ? `${provider === "google" ? "Google" : "Apple"} sign-in isn't configured for this project yet.`
        : "Couldn't start sign-in. Check your connection and try again.");
    }
  }

  return (
    <div className="mt-8 flex flex-col gap-3">
      {/* Google brand guidelines: white button, Google "G", "Continue with Google". */}
      <button type="button" onClick={() => signIn("google")} disabled={pending !== null}
        className={cn("flex h-12 items-center justify-center gap-3 rounded-full border border-[#dadce0] bg-white px-5 font-semibold text-[#1f1f1f] shadow-soft transition hover:bg-[#f8f9fa] disabled:opacity-60")}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
        {pending === "google" ? "Opening Google…" : "Continue with Google"}
      </button>

      {/* Apple Human Interface Guidelines: black button, Apple logo, "Continue with Apple". */}
      <button type="button" onClick={() => signIn("apple")} disabled={pending !== null}
        className="flex h-12 items-center justify-center gap-3 rounded-full bg-black px-5 font-semibold text-white shadow-soft transition hover:bg-[#1d1d1f] disabled:opacity-60">
        <svg width="17" height="20" viewBox="0 0 17 20" aria-hidden fill="currentColor">
          <path d="M14.09 10.6c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.65.8-3.33.8-.69 0-1.75-.78-2.87-.76-1.47.02-2.84.86-3.6 2.18-1.54 2.67-.39 6.62 1.1 8.79.73 1.06 1.6 2.25 2.73 2.2 1.1-.04 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.07 2.65-2.14.84-1.23 1.18-2.42 1.2-2.48-.03-.01-2.3-.88-2.32-3.5zM11.9 4.13c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.54 1.31-.56.65-1.05 1.69-.92 2.68.97.08 1.96-.49 2.56-1.23z" />
        </svg>
        {pending === "apple" ? "Opening Apple…" : "Continue with Apple"}
      </button>

      {error && (
        <div role="alert" className="rounded-2xl bg-coral-100/70 px-4 py-3 text-sm font-semibold text-coral-500">
          {error} <button type="button" className="underline" onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}
    </div>
  );
}
