"use client";

import { useState, useTransition } from "react";
import { Moon, Sun } from "lucide-react";
import { Button, Card, CardTitle, Field, inputClass } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { GlassSegmentedControl } from "@/components/ui/glass";
import { updateSettings } from "@/app/actions/activity";
import { LANGUAGE_LABEL } from "@/lib/format";
import type { Profile } from "@/lib/types";

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-2">
      <span><span className="block text-sm font-bold">{label}</span><span className="block text-xs text-muted">{hint}</span></span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full bg-line-strong transition-colors duration-(--dur-base) peer-checked:bg-pink-500 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring" />
        <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.2)] transition-transform duration-(--spring-dur) ease-spring peer-checked:translate-x-5 peer-active:scale-x-110" />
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
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const toast = useToast();

  // Same limits the server enforces; checked here so mistakes show beside the field.
  const errors: Record<string, string | null> = {
    dn: displayName.trim().length === 0 ? "Enter a name your partner will recognise." : null,
    tz: validTimeZone(timezone) ? null : "Use a time zone like Asia/Kolkata or Europe/London.",
    dg: dailyGoalMinutes >= 15 && dailyGoalMinutes <= 600 ? null : "Pick between 15 and 600 minutes.",
    wg: weeklyProblemGoal >= 1 && weeklyProblemGoal <= 100 ? null : "Pick between 1 and 100 problems.",
  };
  const shown = (id: string) => (touched[id] ? errors[id] : null);
  const blur = (id: string) => () => setTouched((t) => ({ ...t, [id]: true }));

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
      <form noValidate onSubmit={(e) => {
        e.preventDefault();
        const bad = Object.keys(errors).filter((k) => errors[k]);
        if (bad.length) {
          setTouched(Object.fromEntries(bad.map((k) => [k, true])));
          document.getElementById(bad[0])?.focus();
          return;
        }
        save();
      }} className="space-y-7">
        <section className="space-y-4">
          <CardTitle className="mb-0">Profile</CardTitle>
          <Field label="Display name" htmlFor="dn" error={shown("dn")}><input id="dn" value={displayName} maxLength={40} onChange={(e) => setName(e.target.value)} onBlur={blur("dn")} aria-invalid={!!shown("dn")} autoComplete="nickname" className={inputClass} required /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Interview language" htmlFor="lang">
              <select id="lang" value={language} onChange={(e) => setLanguage(e.target.value as Profile["preferred_language"])} className={inputClass}>
                {Object.entries(LANGUAGE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <Field label="Time zone" htmlFor="tz" hint="Used for streaks and daily quests" error={shown("tz")}>
              <input id="tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} onBlur={blur("tz")} aria-invalid={!!shown("tz")} spellCheck={false} className={inputClass} list="tz-list" />
              <datalist id="tz-list">{["UTC", "Asia/Kolkata", "America/New_York", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Asia/Singapore"].map((z) => <option key={z} value={z} />)}</datalist>
            </Field>
          </div>
          <Field label="Interview target date (optional)" htmlFor="td"><input id="td" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={inputClass} /></Field>
        </section>

        <section className="space-y-4">
          <CardTitle className="mb-0">Goals</CardTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Daily study goal (minutes)" htmlFor="dg" error={shown("dg")}><input id="dg" type="number" inputMode="numeric" min={15} max={600} value={dailyGoalMinutes} onChange={(e) => setDaily(Number(e.target.value))} onBlur={blur("dg")} aria-invalid={!!shown("dg")} className={inputClass} /></Field>
            <Field label="Weekly problems goal" htmlFor="wg" error={shown("wg")}><input id="wg" type="number" inputMode="numeric" min={1} max={100} value={weeklyProblemGoal} onChange={(e) => setWeekly(Number(e.target.value))} onBlur={blur("wg")} aria-invalid={!!shown("wg")} className={inputClass} /></Field>
          </div>
        </section>

        <section>
          <CardTitle className="mb-1">Appearance &amp; privacy</CardTitle>
          <GlassSegmentedControl label="Theme" value={theme} onChange={setTheme} className="mb-3 max-w-xs"
            options={[{ value: "light", label: "Light", icon: <Sun className="size-4" aria-hidden /> }, { value: "dark", label: "Dark", icon: <Moon className="size-4" aria-hidden /> }]} />
          <div className="divide-y divide-line">
            <Toggle label="Reduce motion" hint="Turns off idle animations and confetti" checked={reducedMotion} onChange={setReducedMotion} />
            <Toggle label="Animated companion" hint="Your character wanders, studies and reacts. Turn off for calm, still poses." checked={enable3d} onChange={setEnable3d} />
            <Toggle label="Share my study status" hint="Let your partner see when you're in a focus session" checked={showStudyStatus} onChange={setShow} />
          </div>
        </section>
        <Button type="submit" size="lg" pending={pending}>{pending ? "Saving…" : "Save settings"}</Button>
      </form>
    </Card>
  );
}

function validTimeZone(tz: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz.trim() });
    return tz.trim().length > 0;
  } catch {
    return false;
  }
}
