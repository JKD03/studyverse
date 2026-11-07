"use client";

import { useState, useTransition } from "react";
import { Lock } from "lucide-react";
import { AvatarStage } from "@/components/avatars/avatar-stage";
import { Button, Card, CardTitle, cn } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { updateRoomDecor } from "@/app/actions/activity";
import type { CosmeticItem } from "./customizer";

export function DecorPanel({ avatarId, level, items, current, enable3d, reducedMotion }: {
  avatarId: string; level: number; items: CosmeticItem[]; current: string[]; enable3d: boolean; reducedMotion: boolean;
}) {
  const [chosen, setChosen] = useState<string[]>(current);
  const [pending, start] = useTransition();
  const toast = useToast();
  const dirty = chosen.slice().sort().join() !== current.slice().sort().join();

  const toggle = (id: string) => setChosen((c) => {
    if (c.includes(id)) return c.filter((x) => x !== id);
    // Wallpapers are exclusive.
    const base = id.startsWith("decor-wall-") ? c.filter((x) => !x.startsWith("decor-wall-")) : c;
    return [...base, id];
  });

  const save = () => start(async () => {
    const r = await updateRoomDecor(chosen);
    if (!r.ok) return toast({ kind: "error", title: r.error });
    toast({ kind: "success", title: "Study corner updated" });
  });

  return (
    <Card className="overflow-hidden p-0">
      <AvatarStage avatarId={avatarId} variant="room" decor={chosen} height={280} animated={enable3d} reducedMotion={reducedMotion} listen={false}
        className="bg-gradient-to-b from-secondary-50 to-primary-50 dark:from-secondary-700/10 dark:to-primary-700/10" />
      <div className="p-5">
        <CardTitle className="mb-1">Study corner</CardTitle>
        <p className="mb-4 text-sm text-muted">Decorate the room your companion lives in. Items unlock as you level up.</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {items.map((i) => {
            const locked = i.unlock_level > level;
            const on = chosen.includes(i.id);
            return (
              <button key={i.id} type="button" disabled={locked} aria-pressed={on} onClick={() => toggle(i.id)} title={i.description}
                className={cn("relative rounded-2xl border px-3 py-2.5 text-left text-sm font-bold transition",
                  on ? "border-primary-300 bg-primary-50 text-primary-700 dark:bg-primary-700/20 dark:text-primary-100" : "border-line hover:border-line-strong",
                  locked && "cursor-not-allowed opacity-50")}>
                {i.name}
                <span className="block text-xs font-normal text-muted">{locked ? `Level ${i.unlock_level}` : i.description}</span>
                {locked && <Lock className="absolute right-2 top-2 size-3 text-muted" aria-hidden />}
              </button>
            );
          })}
        </div>
        <Button className="mt-4" onClick={save} pending={pending} disabled={!dirty}>{pending ? "Saving…" : "Save study corner"}</Button>
      </div>
    </Card>
  );
}
