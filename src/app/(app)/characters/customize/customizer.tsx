"use client";

import { useState, useTransition } from "react";
import { Lock } from "lucide-react";
import { CharacterSvg } from "@/components/characters/character-svg";
import { Button, Card, cn } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { updateCosmetics } from "@/app/actions/activity";

export interface CosmeticItem { id: string; name: string; kind: "accessory" | "tint" | "decor"; description: string; unlock_level: number; value: string }

export function Customizer({ avatarId, level, items, current }: {
  avatarId: string; level: number; items: CosmeticItem[]; current: { accessory: string | null; tint: string | null };
}) {
  const [accessory, setAccessory] = useState(current.accessory);
  const [tint, setTint] = useState(current.tint);
  const [pending, start] = useTransition();
  const toast = useToast();
  const valueOf = (id: string | null) => items.find((i) => i.id === id)?.value ?? null;

  const save = () => start(async () => {
    const r = await updateCosmetics(accessory, tint);
    if (!r.ok) return toast({ kind: "error", title: r.error });
    toast({ kind: "success", title: "Looking good!" });
  });

  return (
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      <Card className="flex flex-col items-center bg-gradient-to-b from-primary-50 to-secondary-50 lg:sticky lg:top-6 lg:self-start dark:from-primary-700/10 dark:to-secondary-700/10">
        <CharacterSvg id={avatarId} size={220} mood="happy" accessory={valueOf(accessory)} tint={valueOf(tint)} animated />
        <Button className="mt-4 w-full" size="lg" onClick={save} pending={pending}>{pending ? "Saving…" : "Save look"}</Button>
        <p className="mt-2 text-center text-xs text-muted">Cosmetics show on your 2D portrait everywhere in Studyverse. They never affect scoring.</p>
      </Card>
      <div className="space-y-5">
        <Card><h2 className="mb-3 font-display text-title-3 font-semibold">Accessories</h2><CosmeticGrid kind="accessory" items={items} level={level} avatarId={avatarId} selected={accessory} onSelect={setAccessory} /></Card>
        <Card><h2 className="mb-3 font-display text-title-3 font-semibold">Backdrop</h2><CosmeticGrid kind="tint" items={items} level={level} avatarId={avatarId} selected={tint} onSelect={setTint} /></Card>
      </div>
    </div>
  );
}

function CosmeticGrid({ kind, items, level, avatarId, selected, onSelect }: {
  kind: "accessory" | "tint"; items: CosmeticItem[]; level: number; avatarId: string; selected: string | null; onSelect: (id: string | null) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      <button type="button" onClick={() => onSelect(null)} aria-pressed={selected === null}
        className={cn("rounded-2xl border p-3 text-sm font-bold", selected === null ? "border-primary-300 bg-primary-50 dark:bg-primary-700/20" : "border-line")}>None</button>
      {items.filter((i) => i.kind === kind).map((i) => {
        const locked = i.unlock_level > level;
        const isSel = selected === i.id;
        return (
          <button key={i.id} type="button" disabled={locked} aria-pressed={isSel} onClick={() => onSelect(i.id)} title={i.description}
            className={cn("relative flex flex-col items-center gap-1 rounded-2xl border p-2 text-xs font-bold transition",
              isSel ? "border-primary-300 bg-primary-50 dark:bg-primary-700/20" : "border-line hover:border-line-strong", locked && "cursor-not-allowed opacity-50")}>
            {kind === "accessory"
              ? <CharacterSvg id={avatarId} size={52} accessory={i.value} />
              : <span className="size-12 rounded-full border border-line" style={{ background: i.value }} />}
            {i.name}
            {locked && <span className="absolute right-1.5 top-1.5 flex items-center gap-0.5 rounded-full bg-surface px-1.5 text-[0.65rem]"><Lock className="size-2.5" />L{i.unlock_level}</span>}
          </button>
        );
      })}
    </div>
  );
}
