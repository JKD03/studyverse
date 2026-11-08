"use client";

import { useState, useTransition } from "react";
import { Card, CardTitle } from "@/components/ui/primitives";
import { GlassSegmentedControl } from "@/components/ui/glass";
import { useToast } from "@/components/ui/toast";
import { updatePreferences } from "@/app/actions/activity";
import { DASHBOARD_WIDGETS, type CompetitionPeriod, type DashboardPrefs, type DashboardWidget, type PetPrefs } from "@/lib/theme";
import { Toggle } from "./toggle";
import { PetCredit } from "@/components/characters/pet-credit";

const WIDGET_LABEL: Record<DashboardWidget, { label: string; hint: string }> = {
  heatmap: { label: "Activity heatmap", hint: "Daily solving and study activity for the past months" },
  skills: { label: "Skills comparison", hint: "Track-by-track roadmap progress for both of you" },
  revision: { label: "Needs revision", hint: "Topics and problems due for review" },
  achievements: { label: "Recent achievements", hint: "Badges either of you earned lately" },
  partner: { label: "Partner activity", hint: "Your partner's latest progress and shared challenges" },
};

/** Saves each change on its own (no Save button) and rolls back with a message if the save fails. */
function useInstantSave<T>(initial: T, toPatch: (v: T) => Parameters<typeof updatePreferences>[0]) {
  const [value, setValue] = useState(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  const set = (next: T) => {
    const prev = value;
    setValue(next);
    start(async () => {
      const r = await updatePreferences(toPatch(next));
      if (!r.ok) { setValue(prev); toast({ kind: "error", title: "Couldn't save that setting", body: r.error }); }
    });
  };
  return [value, set, pending] as const;
}

export function CompanionPrefs({ initial }: { initial: PetPrefs }) {
  const [pet, setPet] = useInstantSave(initial, (v) => ({ pet: v }));
  return (
    <Card id="companion" className="scroll-mt-24">
      <CardTitle className="mb-1">Companion</CardTitle>
      <p className="mb-2 text-footnote text-muted">Your pet lives in the corner: it walks about, looks around, naps, and gets happy when you earn XP. It decides what to do on its own.</p>
      <div className="divide-y divide-line">
        <Toggle label="Show companion" hint="Hide it any time; your character choice is kept" checked={pet.visible} onChange={(visible) => setPet({ ...pet, visible })} />
        <Toggle label="Speech bubbles" hint="Occasional short messages, never more than one every minute or so" checked={pet.speech} disabled={!pet.visible} onChange={(speech) => setPet({ ...pet, speech })} />
        <Toggle label="Idle animation" hint="Small movements while it waits. Off keeps it still until you tap it" checked={pet.idle} disabled={!pet.visible} onChange={(idle) => setPet({ ...pet, idle })} />
      </div>
      <PetCredit className="mt-3" />
    </Card>
  );
}

export function DashboardSettings({ initial }: { initial: DashboardPrefs }) {
  const [period, setPeriod] = useInstantSave<CompetitionPeriod>(initial.period, (v) => ({ dashboard: { period: v } }));
  const [hidden, setHidden] = useInstantSave<DashboardWidget[]>(initial.hidden, (v) => ({ dashboard: { hidden: v } }));
  return (
    <Card id="dashboard" className="scroll-mt-24">
      <CardTitle className="mb-1">Dashboard</CardTitle>
      <p className="mb-3 text-footnote text-muted">Which competition view opens first, and which insights to show below it.</p>
      <p className="mb-1.5 text-sm font-bold">Competition opens on</p>
      <GlassSegmentedControl label="Default competition period" value={period} onChange={setPeriod} className="mb-4 max-w-xs"
        options={[{ value: "week", label: "This week" }, { value: "all", label: "All time" }]} />
      <div className="divide-y divide-line">
        {DASHBOARD_WIDGETS.map((w) => (
          <Toggle key={w} label={WIDGET_LABEL[w].label} hint={WIDGET_LABEL[w].hint} checked={!hidden.includes(w)}
            onChange={(show) => setHidden(show ? hidden.filter((x) => x !== w) : [...hidden, w])} />
        ))}
      </div>
    </Card>
  );
}
