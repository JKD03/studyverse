"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { skipRevision } from "@/app/actions/learning";

export function SkipButton({ revisionId }: { revisionId: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Button size="sm" variant="ghost" disabled={pending} onClick={() => start(async () => {
      const r = await skipRevision(revisionId);
      if (!r.ok) toast({ kind: "error", title: r.error });
      else toast({ kind: "info", title: "Moved to tomorrow" });
    })}>Snooze 1 day</Button>
  );
}
