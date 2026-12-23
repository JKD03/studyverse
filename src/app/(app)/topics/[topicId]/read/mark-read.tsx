"use client";

import { useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { useRewardToast, useToast } from "@/components/ui/toast";
import { markNotesRead } from "@/app/actions/learning";

export function MarkReadButton({ topicId, alreadyRead }: { topicId: string; alreadyRead: boolean }) {
  const [read, setRead] = useState(alreadyRead);
  const [pending, start] = useTransition();
  const toast = useToast();
  const reward = useRewardToast();
  if (read) return <span className="flex items-center gap-1.5 text-sm font-bold text-mint-700 dark:text-mint-300"><CheckCircle2 className="size-5" /> Notes read</span>;
  return (
    <Button pending={pending} onClick={() => start(async () => {
      const r = await markNotesRead(topicId);
      if (!r.ok) return toast({ kind: "error", title: r.error });
      setRead(true);
      reward(r.data, "Notes marked as read");
    })}>{pending ? "Saving…" : "Mark notes as read"}</Button>
  );
}
