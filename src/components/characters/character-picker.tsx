"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { CHARACTERS } from "@/lib/characters";
import { CharacterSvg } from "./character-svg";
import { CharacterStage } from "./character-stage";
import { Badge, Button, cn } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { chooseAvatar } from "@/app/actions/onboarding";

export interface AvatarMeta {
  id: string;
  name: string;
  tagline: string;
  personality: string;
  collection: "animal" | "popculture";
  attribution: string | null;
}

export function CharacterPicker({
  avatars, current, enable3d, reducedMotion, onDone, confirmLabel = "Choose this character",
}: {
  avatars: AvatarMeta[]; current: string | null; enable3d: boolean; reducedMotion: boolean; onDone?: () => void; confirmLabel?: string;
}) {
  const [selected, setSelected] = useState(current ?? avatars[0]?.id ?? "bunny");
  const [pending, start] = useTransition();
  const toast = useToast();
  const meta = avatars.find((a) => a.id === selected);

  const confirm = () => start(async () => {
    const r = await chooseAvatar(selected);
    if (!r.ok) return toast({ kind: "error", title: r.error });
    toast({ kind: "success", title: `${meta?.name ?? "Character"} is ready to study!` });
    onDone?.();
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div>
        {(["animal", "popculture"] as const).map((col) => (
          <fieldset key={col} className="mb-6">
            <legend className="mb-3 text-xs font-extrabold uppercase tracking-[0.16em] text-muted">
              {col === "animal" ? "Cute animal collection" : "Pop-culture collection"}
            </legend>
            <div role="radiogroup" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {CHARACTERS.filter((c) => c.collection === col).map((c) => {
                const a = avatars.find((x) => x.id === c.id);
                const isSel = selected === c.id;
                return (
                  <button key={c.id} type="button" role="radio" aria-checked={isSel} onClick={() => setSelected(c.id)}
                    className={cn("relative flex flex-col items-center gap-1 rounded-2xl border bg-surface p-3 text-center transition-all",
                      isSel ? "border-pink-300 shadow-lift ring-2 ring-pink-200 dark:ring-pink-700/40" : "border-line hover:-translate-y-0.5 hover:border-line-strong")}>
                    {isSel && <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-pink-500 text-white"><Check className="size-3.5" /></span>}
                    <CharacterSvg id={c.id} size={76} mood={isSel ? "happy" : "idle"} />
                    <span className="text-sm font-bold text-ink">{a?.name ?? c.name}</span>
                    <span className="line-clamp-1 text-xs text-muted">{a?.tagline}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <aside className="rounded-3xl border border-line bg-gradient-to-b from-pink-50 to-lav-50 p-5 lg:sticky lg:top-6 lg:self-start dark:from-pink-700/10 dark:to-lav-700/10" aria-live="polite">
        <CharacterStage id={selected} enable3d={enable3d} reducedMotion={reducedMotion} size={240} mood="happy" />
        <h3 className="mt-2 font-display text-2xl font-semibold">{meta?.name}</h3>
        <p className="mt-1 text-sm text-ink-soft">{meta?.personality}</p>
        {meta?.attribution && <Badge tone="lav" className="mt-3">Fan-inspired · not official artwork</Badge>}
        <p className="mt-3 text-xs text-muted">Characters are cosmetic only — they never affect scores.</p>
        <Button className="mt-4 w-full" size="lg" onClick={confirm} disabled={pending}>
          {pending ? "Saving…" : confirmLabel}
        </Button>
      </aside>
    </div>
  );
}
