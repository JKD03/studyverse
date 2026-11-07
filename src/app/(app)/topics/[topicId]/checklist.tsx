"use client";

import { useOptimistic, useTransition } from "react";
import { Check } from "lucide-react";
import { cn } from "@/components/ui/primitives";
import { useRewardToast, useToast } from "@/components/ui/toast";
import { toggleChecklistItem } from "@/app/actions/learning";

export function Checklist({ topicId, items, checked }: { topicId: string; items: string[]; checked: number[] }) {
  const [optimistic, setOptimistic] = useOptimistic(new Set(checked), (state, { i, on }: { i: number; on: boolean }) => {
    const next = new Set(state);
    if (on) next.add(i); else next.delete(i);
    return next;
  });
  const [, start] = useTransition();
  const toast = useToast();
  const reward = useRewardToast();

  const toggle = (i: number) => {
    const on = !optimistic.has(i);
    start(async () => {
      setOptimistic({ i, on });
      const r = await toggleChecklistItem(topicId, i, on);
      if (!r.ok) toast({ kind: "error", title: r.error });
      else if (r.data.state === "completed" && on) reward({ xpAwarded: 0, newAchievements: r.data.newAchievements }, "Topic completed! 🎉");
      else reward({ newAchievements: r.data.newAchievements });
    });
  };

  return (
    <ol className="space-y-2">
      {items.map((item, i) => {
        const on = optimistic.has(i);
        return (
          <li key={i}>
            <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle(i)}
              className={cn("flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition",
                on ? "border-mint-300 bg-mint-100/60 dark:bg-mint-700/15" : "border-line hover:border-secondary-300")}>
              <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border",
                on ? "border-mint-500 bg-mint-500 text-white" : "border-line-strong")}>{on && <Check className="size-3.5" />}</span>
              <span className={on ? "text-ink" : "text-ink-soft"}><span className="mr-1 font-bold text-muted">{i + 1}.</span>{item}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
