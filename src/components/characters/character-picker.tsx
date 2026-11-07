"use client";

import { useRef, useState, useTransition, type KeyboardEvent } from "react";
import { Check } from "lucide-react";
import { CHARACTERS } from "@/lib/characters";
import { behaviorFor } from "@/lib/avatars/behaviors";
import type { AvatarController } from "@/lib/avatars/controller";
import { CharacterSvg } from "./character-svg";
import { AvatarStage } from "@/components/avatars/avatar-stage";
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

/**
 * Character gallery with a live preview. Previewing never changes the saved character —
 * only the confirm button does (when `confirmable`).
 */
export function CharacterPicker({
  avatars, current, enable3d, reducedMotion, onDone, confirmLabel = "Choose this character", confirmable = true,
}: {
  avatars: AvatarMeta[]; current: string | null; enable3d: boolean; reducedMotion: boolean; onDone?: () => void;
  confirmLabel?: string; confirmable?: boolean;
}) {
  const [selected, setSelected] = useState(current ?? avatars[0]?.id ?? "bunny");
  const [saved, setSaved] = useState(current);
  const [pending, start] = useTransition();
  const toast = useToast();
  const ctrl = useRef<AvatarController | null>(null);
  const meta = avatars.find((a) => a.id === selected);
  const order = CHARACTERS.map((c) => c.id);

  const confirm = () => start(async () => {
    const r = await chooseAvatar(selected);
    if (!r.ok) return toast({ kind: "error", title: r.error });
    setSaved(selected);
    toast({ kind: "success", title: `${meta?.name ?? "Character"} is ready to study` });
    onDone?.();
  });

  // Arrow keys move through all ten, like a native radio group.
  const onKey = (e: KeyboardEvent) => {
    const i = order.indexOf(selected);
    const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!next) return;
    e.preventDefault();
    const id = order[(i + next + order.length) % order.length];
    setSelected(id);
    document.getElementById(`char-${id}`)?.focus();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div onKeyDown={onKey}>
        {(["animal", "popculture"] as const).map((col) => (
          <fieldset key={col} className="mb-6">
            <legend className="mb-3 text-sm font-bold text-muted">{col === "animal" ? "Animal friends" : "Fan-inspired heroes"}</legend>
            <div role="radiogroup" aria-label={col === "animal" ? "Animal friends" : "Fan-inspired heroes"} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {CHARACTERS.filter((c) => c.collection === col).map((c) => {
                const a = avatars.find((x) => x.id === c.id);
                const isSel = selected === c.id;
                return (
                  <button key={c.id} id={`char-${c.id}`} type="button" role="radio" aria-checked={isSel} tabIndex={isSel ? 0 : -1}
                    onClick={() => setSelected(c.id)}
                    className={cn("group relative flex flex-col items-center gap-1 rounded-3xl bg-surface p-3 text-center transition-[transform,box-shadow] duration-200",
                      isSel ? "shadow-lift ring-2 ring-primary-300" : "shadow-soft hover:-translate-y-0.5 hover:shadow-lift")}>
                    {saved === c.id && <span className="absolute left-2.5 top-2.5 rounded-full bg-mint-100 px-2 py-0.5 text-[0.65rem] font-bold text-mint-700">Yours</span>}
                    {isSel && <span className="absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-full bg-primary-500 text-white"><Check className="size-3.5" /></span>}
                    <CharacterSvg id={c.id} size={84} mood={isSel ? "happy" : "idle"} className="transition-transform duration-300 group-hover:scale-105" />
                    <span className="text-sm font-bold text-ink">{a?.name ?? c.name}</span>
                    <span className="line-clamp-1 text-xs text-muted">{a?.tagline}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <aside className="overflow-hidden rounded-[2rem] bg-gradient-to-b from-primary-50 via-surface to-secondary-50 shadow-lift lg:sticky lg:top-6 lg:self-start dark:from-primary-700/10 dark:via-surface dark:to-secondary-700/10" aria-live="polite">
        <AvatarStage key={selected} avatarId={selected} variant="pedestal" height={320} animated={enable3d} reducedMotion={reducedMotion}
          listen={false} greet actions="bar" controllerRef={ctrl} />
        <div className="px-5 pb-5">
          <h3 className="mt-2 font-display text-title-2 font-semibold">{meta?.name}</h3>
          <p className="mt-1 text-sm text-ink-soft">{behaviorFor(selected).personality}</p>
          {meta?.attribution && <Badge tone="secondary" className="mt-3">Fan-inspired · not official artwork</Badge>}
          <p className="mt-3 text-xs text-muted">Tap your companion to say hi, or pick an activity above. Characters are cosmetic and never affect scores.</p>
          {confirmable && (
            <Button className="mt-4 w-full" size="lg" onClick={confirm} pending={pending} disabled={saved === selected}>
              {pending ? "Saving…" : saved === selected ? "This is your character" : confirmLabel}
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}
