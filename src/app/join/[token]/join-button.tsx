"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { acceptInvitation } from "@/app/actions/onboarding";

export function JoinButton({ token }: { token: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Button size="lg" className="mt-6" disabled={pending} onClick={() => start(async () => {
      const r = await acceptInvitation(token);
      if (r && !r.ok) toast({ kind: "error", title: r.error });
    })}>
      {pending ? "Joining…" : "Join study group"}
    </Button>
  );
}
