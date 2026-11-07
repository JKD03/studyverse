"use client";

import { useEffect, useState } from "react";
import { Card, CardTitle, Badge } from "@/components/ui/primitives";
import { createClient } from "@/lib/supabase/client";

type Identity = { provider: string; identity_id: string };

/** How you sign in. Studyverse uses Google only; this confirms which account is connected. */
export function IdentityPanel() {
  const [identities, setIdentities] = useState<Identity[] | null>(null);

  useEffect(() => {
    void createClient().auth.getUserIdentities().then(({ data }) => setIdentities((data?.identities ?? []) as Identity[]));
  }, []);

  const google = identities?.some((i) => i.provider === "google");
  return (
    <Card>
      <CardTitle>Sign-in method</CardTitle>
      {identities === null ? <div className="skeleton h-10" /> : (
        <p className="flex items-center justify-between text-sm">
          <span className="font-bold">Google</span>
          {google ? <Badge tone="mint">Connected</Badge> : <Badge>Not connected</Badge>}
        </p>
      )}
      <p className="mt-3 text-xs text-muted">Studyverse signs you in with Google. Your password stays with Google; we never see it.</p>
    </Card>
  );
}
