"use client";

import { useState, useTransition } from "react";
import { Button, Card, CardTitle, Field, cn, inputClass } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { updateSettings } from "@/app/actions/activity";
import { LANGUAGE_LABEL } from "@/lib/format";
import type { Profile } from "@/lib/types";

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-2">
      <span><span className="block text-sm font-bold">{label}</span><span className="block text-xs text-muted">{hint}</span></span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full bg-line-strong transition peer-checked:bg-pink-500 peer-focus-visible:ring-2 peer-focus-visible:ring-ring" />
        <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

export function SettingsForm({ profile }: { profile: Profile }) {
  const p = profile.preferences;
  const [displayName, setName] = useState(profile.display_name);
  const [language, setLanguage] = useState(profile.preferred_language);
  const [timezone, setTimezone] = useState(profile.timezone);
  const [targetDate, setTargetDate] = useState(profile.target_date ?? "");
  const [theme, setTheme] = useState<"light" | "dark">(p.theme ?? "light");
  const [reducedMotion, setReducedMotion] = useState(!!p.reducedMotion);
  const [showStudyStatus, setShow] = useState(p.showStudyStatus !== false);
  const [enable3d, setEnable3d] = useState(p.enable3d !== false);
  const [dailyGoalMinutes, setDaily] = useState(p.dailyGoalMinutes ?? 90);
  const [weeklyProblemGoal, setWeekly] = useState(p.weeklyProblemGoal ?? 15);
  const [pending, start] = useTransition();
  const toast = useToast();

  const save = () => start(async () => {
    const r = await updateSettings({
      displayName, language, timezone, targetDate: targetDate || null,
      preferences: { theme, reducedMotion, showStudyStatus, enable3d, dailyGoalMinutes, weeklyProblemGoal },
    });
    if (!r.ok) return toast({ kind: "error", title: r.error });
    document.documentElement.dataset.theme = theme;
    toast({ kind: "success", title: "Settings saved" });
  });

  return (
    <Card>
      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-6">
        <section className="space-y-4">
          <CardTitle className="mb-0">Profile</CardTitle>
          <Field label="Display name" htmlFor="dn"><input id="dn" value={displayName} maxLength={40} onChange={(e) => setName(e.target.value)} className={inputClass} required /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Interview language" htmlFor="lang">
              <select id="lang" value={language} onChange={(e) => setLanguage(e.target.value as Profile["preferred_language"])} className={inputClass}>
                {Object.entries(LANGUAGE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <Field label="Time zone" htmlFor="tz" hint="Used for streaks and daily quests">
              <input id="tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} className={inputClass} list="tz-list" />
              <datalist id="tz-list">{["UTC", "Asia/Kolkata", "America/New_York", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Asia/Singapore"].map((z) => <option key={z} value={z} />)}</datalist>
            </Field>
          </div>
          <Field label="Interview target date (optional)" htmlFor="td"><input id="td" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={inputClass} /></Field>
        </section>

        <section className="space-y-4">
          <CardTitle className="mb-0">Goals</CardTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Daily study goal (minutes)" htmlFor="dg"><input id="dg" type="number" min={15} max={600} value={dailyGoalMinutes} onChange={(e) => setDaily(Number(e.target.value))} className={inputClass} /></Field>
            <Field label="Weekly problems goal" htmlFor="wg"><input id="wg" type="number" min={1} max={100} value={weeklyProblemGoal} onChange={(e) => setWeekly(Number(e.target.value))} className={inputClass} /></Field>
          </div>
        </section>

        <section>
          <CardTitle className="mb-1">Appearance &amp; privacy</CardTitle>
          <div className="mb-2 flex gap-2" role="radiogroup" aria-label="Theme">
            {(["light", "dark"] as const).map((t) => (
              <button key={t} type="button" role="radio" aria-checked={theme === t} onClick={() => setTheme(t)}
                className={cn("flex-1 rounded-xl border py-2 text-sm font-bold capitalize", theme === t ? "border-lav-300 bg-lav-100 text-lav-700 dark:bg-lav-700/25 dark:text-lav-100" : "border-line")}>{t}</button>
            ))}
          </div>
          <div className="divide-y divide-line">
            <Toggle label="Reduce motion" hint="Turns off idle animations and confetti" checked={reducedMotion} onChange={setReducedMotion} />
            <Toggle label="3D characters" hint="Use the 3D model where available (falls back to 2D automatically)" checked={enable3d} onChange={setEnable3d} />
            <Toggle label="Share my study status" hint="Let your partner see when you're in a focus session" checked={showStudyStatus} onChange={setShow} />
          </div>
        </section>
        <Button type="submit" size="lg" disabled={pending}>{pending ? "Saving…" : "Save settings"}</Button>
      </form>
    </Card>
  );
}
