"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Play } from "lucide-react";
import { startAssessment } from "@/app/actions/assessments";
import { Button, Field, cn, inputClass } from "@/components/ui/primitives";
import { GlassSegmentedControl } from "@/components/ui/glass";
import { useToast } from "@/components/ui/toast";
import { formatDuration, type AssessmentMode } from "@/lib/assessments";

function useStart() {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const run = (mode: AssessmentMode, opts: { topicId?: string | null; trackId?: string | null; count?: number | null; minutes?: number | null }) =>
    start(async () => {
      const r = await startAssessment({ mode, topicId: opts.topicId ?? null, trackId: opts.trackId ?? null, count: opts.count ?? null, minutes: opts.minutes ?? null, seed: null });
      if (!r.ok) return toast({ kind: "error", title: r.error });
      router.push(`/assess/${r.data.id}`);
    });
  return { pending, run };
}

export function StartButton({ mode, topicId, trackId, count, children, variant = "primary", className }: {
  mode: AssessmentMode; topicId?: string | null; trackId?: string | null; count?: number | null; children: ReactNode;
  variant?: "primary" | "secondary" | "soft"; className?: string;
}) {
  const { pending, run } = useStart();
  return (
    <Button variant={variant} className={className} pending={pending} onClick={() => run(mode, { topicId, trackId, count })}>
      {!pending && <Play className="size-4" />} {children}
    </Button>
  );
}

/** Timed challenge: choose length and limit; the estimate updates from the pool's real per-question minutes. */
export function TimedStart({ topicId, trackId, avgMinutes, maxCount }: { topicId?: string | null; trackId?: string | null; avgMinutes: number; maxCount: number }) {
  const { pending, run } = useStart();
  const [count, setCount] = useState(Math.min(10, maxCount));
  const suggested = Math.max(5, Math.ceil(count * avgMinutes));
  const [minutes, setMinutes] = useState<number | null>(null);
  const limit = minutes ?? suggested;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Questions" htmlFor={`tc-${topicId ?? trackId}`}>
          <input id={`tc-${topicId ?? trackId}`} type="number" min={5} max={Math.min(30, maxCount)} className={inputClass} value={count}
            onChange={(e) => setCount(Math.max(5, Math.min(Math.min(30, maxCount), Number(e.target.value) || 5)))} />
        </Field>
        <Field label="Minutes" htmlFor={`tm-${topicId ?? trackId}`} hint={`Suggested ${suggested}`}>
          <input id={`tm-${topicId ?? trackId}`} type="number" min={1} max={240} className={inputClass} value={limit}
            onChange={(e) => setMinutes(Math.max(1, Math.min(240, Number(e.target.value) || 1)))} />
        </Field>
      </div>
      <Button variant="secondary" pending={pending} onClick={() => run("timed", { topicId, trackId, count, minutes: limit })}>
        {!pending && <Play className="size-4" />} Start {formatDuration(limit)} challenge
      </Button>
    </div>
  );
}

export function CountStart({ mode, options, trackId, avgMinutes, label }: {
  mode: "mixed" | "track"; options: number[]; trackId?: string; avgMinutes: number; label: string;
}) {
  const { pending, run } = useStart();
  const [count, setCount] = useState(options[0]);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <GlassSegmentedControl label={`${label} length`} size="sm" value={String(count)} onChange={(v) => setCount(Number(v))}
        options={options.map((n) => ({ value: String(n), label: `${n} Qs` }))} />
      <Button pending={pending} onClick={() => run(mode, { trackId, count })}>
        {!pending && <Play className="size-4" />} Start · about {formatDuration(Math.ceil(count * avgMinutes))}
      </Button>
    </div>
  );
}

export function TrackStart({ tracks }: { tracks: { id: string; title: string; questions: number; avgMinutes: number }[] }) {
  const [trackId, setTrackId] = useState(tracks[0]?.id ?? "");
  const t = tracks.find((x) => x.id === trackId);
  return (
    <div className="space-y-3">
      <label className="block">
        <span className="sr-only">Track</span>
        <select className={cn(inputClass, "w-full")} value={trackId} onChange={(e) => setTrackId(e.target.value)}>
          {tracks.map((x) => <option key={x.id} value={x.id}>{x.title} ({x.questions} questions)</option>)}
        </select>
      </label>
      {t && <CountStart key={t.id} mode="track" trackId={t.id} options={[20, 30, 40].filter((n) => n <= Math.max(10, t.questions))} avgMinutes={t.avgMinutes} label="Track assessment" />}
    </div>
  );
}
