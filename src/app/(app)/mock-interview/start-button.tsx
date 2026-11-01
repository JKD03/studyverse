"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { startMock } from "@/app/actions/activity";

export function StartMockButton({ kind, disabled }: { kind: string; disabled: boolean }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Button disabled={disabled || pending} onClick={() => start(async () => {
      const r = await startMock(kind);
      if (r && !r.ok) toast({ kind: "error", title: r.error });
    })}>{pending ? "Preparing…" : "Start mock"}</Button>
  );
}
