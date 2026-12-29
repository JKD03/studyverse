"use client";

import { useEffect, useRef, useState, useTransition, type CSSProperties } from "react";
import { Send, X } from "lucide-react";
import { claimPrank, finishPrank, sendPrank, type Delivery, type Prank } from "@/app/actions/pranks";
import { CharacterSvg } from "@/components/characters/character-svg";
import { GlassDialog } from "@/components/ui/glass";
import { Button, cn } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { prefersReducedMotion } from "@/lib/motion";
import "./pranks.css";

const scenes = {
  duck: { pet: "duckling", name: "Duck flyby", line: "Special delivery from first place!", prop: "💩" },
  cat: { pet: "cat", name: "Paw takeover", line: "Just walking all over the leaderboard.", prop: "🐾" },
  frog: { pet: "frog", name: "Pond splash", line: "How’s the view from the shallow end?", prop: "💦" },
  turtle: { pet: "turtle", name: "Slow clap", line: "Even I’m waiting for you to catch up.", prop: "👏" },
  bunny: { pet: "bunny", name: "Carrot cannon", line: "Here’s a little motivation. Hop to it!", prop: "🥕" },
} satisfies Record<Prank, { pet: string; name: string; line: string; prop: string }>;

export function PrankPicker({ partner }: { partner: string }) {
  const [open, setOpen] = useState(false);
  const [choice, choose] = useState<Prank>("duck");
  const [preview, setPreview] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const send = () => start(async () => {
    const result = await sendPrank(choice);
    if (!result.ok) return toast({ kind: "error", title: result.error });
    setOpen(false);
    toast({ kind: "success", title: `${scenes[choice].name} queued for ${partner}` });
  });

  return (
    <div className="tile tone-butter flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] px-5 py-3">
      <CharacterSvg id="duckling" size={46} mood="cheer" />
      <p className="min-w-36 flex-1 font-semibold">You’re leading this week. Give {partner} a hard time?</p>
      <Button variant="secondary" onClick={() => setOpen(true)}>Send a prank</Button>
      <GlassDialog open={open && !preview} onClose={() => setOpen(false)} title={`Prank ${partner}`}
        description="They’ll see it full screen the next time they open Studyverse."
        actions={<>
          <Button variant="secondary" disabled={pending} onClick={() => setPreview(true)}>Preview</Button>
          <Button pending={pending} onClick={send}><Send className="size-4" /> Send {scenes[choice].name}</Button>
        </>}>
        <div className="space-y-1">
          {(Object.keys(scenes) as Prank[]).map((key) => (
            <button key={key} type="button" aria-pressed={choice === key} disabled={pending} onClick={() => choose(key)}
              className={cn("flex w-full items-center gap-3 rounded-2xl p-2 text-left", choice === key ? "bg-primary-300/25 ring-2 ring-primary-500" : "hover:bg-ink/5")}>
              <CharacterSvg id={scenes[key].pet} size={48} mood="happy" />
              <span className="flex-1"><strong>{scenes[key].name}</strong><span className="block text-sm text-muted">{scenes[key].line}</span></span>
              <span aria-hidden className="text-xl">{scenes[key].prop}</span>
            </button>
          ))}
        </div>
      </GlassDialog>
      {preview && <PrankScene kind={choice} onClose={() => setPreview(false)} />}
    </div>
  );
}

export function PrankInbox({ partner }: { partner: string }) {
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  useEffect(() => {
    let active = true;
    let busy = false;
    const check = async () => {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const result = await claimPrank();
        if (active && result.ok && result.data && !document.hidden) setDelivery(result.data);
      } finally {
        busy = false;
      }
    };
    const timer = setTimeout(check, 0);
    document.addEventListener("visibilitychange", check);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  if (!delivery) return null;
  return <PrankScene kind={delivery.kind} partner={partner} onClose={() => {
    setDelivery(null);
    void finishPrank(delivery.id);
  }} />;
}

function PrankScene({ kind, partner, onClose }: { kind: Prank; partner?: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [still] = useState(() => typeof window !== "undefined" && prefersReducedMotion());
  const scene = scenes[kind];
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const timer = setTimeout(() => el.close(), still ? 3500 : 5700);
    return () => clearTimeout(timer);
  }, [still]);

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="prank-title" className="prank-stage" data-kind={kind} data-still={still}>
      <div className="prank-sky" aria-hidden>
        <div className="prank-actor">
          <CharacterSvg id={scene.pet} size={180} mood="cheer" animated={!still} />
        </div>
        {!still && Array.from({ length: kind === "duck" ? 7 : 12 }, (_, i) => (
          <span key={i} className="prank-prop" style={{
            "--i": i, "--alternate": i % 2 ? -1 : 1, "--angle": `${i * 30}deg`,
            "--landing": `${32 + (i * 37) % 46}dvh`,
          } as CSSProperties}>{scene.prop}</span>
        ))}
      </div>
      <div className="prank-caption">
        <p className="mb-1 text-sm font-bold">{partner ? `${partner} sent you a prank` : "Preview"} · {scene.name}</p>
        <h2 id="prank-title" className="text-balance font-display text-2xl font-bold sm:text-4xl">{scene.line}</h2>
      </div>
      <button type="button" className="prank-skip" onClick={() => dialog.current?.close()}><X size={18} /> Skip</button>
    </dialog>
  );
}
