"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/primitives";
import { useRewardToast, useToast } from "@/components/ui/toast";
import { claimChallenge } from "@/app/actions/activity";
import { emitAvatarEvent } from "@/lib/avatars/events";

export function ClaimButton({ challengeId, disabled }: { challengeId: string; disabled: boolean }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const reward = useRewardToast();
  return (
    <Button size="sm" disabled={disabled || pending} onClick={() => start(async () => {
      const r = await claimChallenge(challengeId);
      if (!r.ok) return toast({ kind: "error", title: r.error });
      emitAvatarEvent({ type: "challenge" });
      reward(r.data, "Challenge complete!");
    })}>{pending ? "Claiming…" : disabled ? "Keep going" : "Claim reward"}</Button>
  );
}
