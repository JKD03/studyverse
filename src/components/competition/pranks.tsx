"use client";

import { useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { Send, X, Drama, Play } from "lucide-react";
import { claimPrank, finishPrank, sendPrank, type Delivery, type Prank } from "@/app/actions/pranks";
import { GlassDialog } from "@/components/ui/glass";
import { Button, cn } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { prefersReducedMotion } from "@/lib/motion";
import "./pranks.css";

const scenes = {
  duck: { name: "Duck flyby", description: "One flight, one very messy landing." },
  cat: { name: "Paw takeover", description: "Five muddy prints on the glass." },
  frog: { name: "Pond splash", description: "A running start and a wall of water." },
  turtle: { name: "Slow clap", description: "Three painfully slow rounds of applause." },
  bunny: { name: "Carrot cannon", description: "A volley of carrots from a tiny launcher." },
} satisfies Record<Prank, { name: string; description: string }>;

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
      <Drama className="size-7" aria-hidden />
      <p className="min-w-36 flex-1 font-semibold">You’re leading this week. Give {partner} a hard time?</p>
      <Button variant="secondary" onClick={() => setOpen(true)}>Send a prank</Button>
      <GlassDialog open={open && !preview} onClose={() => setOpen(false)} title={`Prank ${partner}`}
        description="It plays when they next open their dashboard."
        actions={<>
          <Button variant="secondary" disabled={pending} onClick={() => setPreview(true)}>Preview</Button>
          <Button pending={pending} onClick={send}><Send className="size-4" /> Send {scenes[choice].name}</Button>
        </>}>
        <div className="space-y-1.5">
          {(Object.keys(scenes) as Prank[]).map((key) => (
            <button key={key} type="button" aria-pressed={choice === key} disabled={pending} onClick={() => choose(key)}
              className={cn("flex w-full items-center gap-3 rounded-2xl p-2 text-left", choice === key ? "bg-primary-300/25 ring-2 ring-primary-500" : "hover:bg-ink/5")}>
              <span className="flex-1"><strong>{scenes[key].name}</strong><span className="block text-sm text-muted">{scenes[key].description}</span></span>
              {choice === key && <Play aria-hidden className="size-4" />}
            </button>
          ))}
        </div>
      </GlassDialog>
      {preview && <PrankScene kind={choice} onClose={() => setPreview(false)} />}
    </div>
  );
}

export function PrankInbox() {
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  useEffect(() => {
    let active = true;
    let busy = false;
    const check = async () => {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const result = await claimPrank();
        if (active && result.ok && result.data) setDelivery(result.data);
      } catch {
        // Retry a failed check when the dashboard becomes visible again.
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
  return <PrankScene kind={delivery.kind} onClose={(played) => {
    setDelivery(null);
    if (played) void finishPrank(delivery.id).catch(() => {});
  }} />;
}

function PrankScene({ kind, onClose }: { kind: Prank; onClose: (played: boolean) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const failed = useEffectEvent(() => onClose(false));
  useEffect(() => {
    const el = dialog.current!;
    const controller = new AbortController();
    const still = prefersReducedMotion();
    let context: AudioContext | null = null;
    try {
      if (!still && window.AudioContext) context = new AudioContext();
    } catch {
      // Playback can continue silently if the browser denies audio.
    }
    const close = () => {
      if (el.open) el.close();
      else failed();
    };
    // End before the database claim expires. Never block input while assets load.
    const safety = setTimeout(close, 24000);
    import("./pranks/play").then(async ({ play }) => {
      if (controller.signal.aborted) return;
      await play(kind, el, still, context, controller.signal, close);
      if (!controller.signal.aborted) el.showModal();
    }).catch(() => {
      if (!controller.signal.aborted) close();
    });
    return () => {
      clearTimeout(safety);
      controller.abort();
      void context?.close().catch(() => {});
    };
  }, [kind]);

  return (
    <dialog ref={dialog} aria-label="Animation" onClose={event => onClose(event.currentTarget.dataset.ready === "true")}
      className="prank-stage" data-kind={kind}>
      <canvas aria-hidden />
      <canvas aria-hidden />
      {kind === "frog" && (
        <svg aria-hidden width="0" height="0">
          <filter id="sv-pond-refraction" colorInterpolationFilters="sRGB">
            <feTurbulence baseFrequency=".012 .021" numOctaves="2" seed="8" result="waves" />
            <feDisplacementMap in="SourceGraphic" in2="waves" scale="0" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      <button type="button" aria-label="Skip" className="prank-skip" onClick={() => dialog.current?.close()}>
        <X size={18} aria-hidden />
      </button>
    </dialog>
  );
}
