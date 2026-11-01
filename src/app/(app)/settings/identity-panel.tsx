"use client";

import { useEffect, useState } from "react";
import { Button, Card, CardTitle, Badge } from "@/components/ui/primitives";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast";

type Identity = { provider: string; identity_id: string };

/**
 * Sign-in methods. Linking a second provider requires completing that provider's OAuth flow
 * while signed in (Supabase manual linking), so accounts are only merged with verified consent.
 */
export function IdentityPanel() {
  const [identities, setIdentities] = useState<Identity[] | null>(null);
  const toast = useToast();

  useEffect(() => {
    void createClient().auth.getUserIdentities().then(({ data }) => setIdentities((data?.identities ?? []) as Identity[]));
  }, []);

  const link = async (provider: "google" | "apple") => {
    const { error } = await createClient().auth.linkIdentity({ provider, options: { redirectTo: `${window.location.origin}/auth/callback?next=/settings` } });
    if (error) toast({ kind: "error", title: "Couldn't link account", body: error.message.includes("manual linking") ? "Account linking is disabled for this project." : error.message });
  };

  const has = (p: string) => identities?.some((i) => i.provider === p);
  return (
    <Card>
      <CardTitle>Sign-in methods</CardTitle>
      {identities === null ? <div className="skeleton h-10" /> : (
        <ul className="space-y-2 text-sm">
          {(["google", "apple"] as const).map((p) => (
            <li key={p} className="flex items-center justify-between">
              <span className="font-bold capitalize">{p}</span>
              {has(p) ? <Badge tone="mint">Connected</Badge> : <Button size="sm" variant="secondary" onClick={() => link(p)}>Link {p === "google" ? "Google" : "Apple"}</Button>}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">
        Linking lets you sign in with either provider to the same progress. You&apos;ll be asked to sign in with the other provider to prove it&apos;s you.
      </p>
    </Card>
  );
}
