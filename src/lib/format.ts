import type { LearningState } from "./types";

export const STATE_LABEL: Record<LearningState, string> = {
  not_started: "Not started",
  learning: "Learning",
  practicing: "Practicing",
  completed: "Completed",
  mastered: "Mastered",
};

export const LANGUAGE_LABEL: Record<string, string> = {
  cpp: "C++", java: "Java", python: "Python", javascript: "JavaScript", go: "Go",
};

export function relativeTime(iso: string, now = Date.now()): string {
  const diff = new Date(iso).getTime() - now;
  const abs = Math.abs(diff);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86_400_000], ["hour", 3_600_000], ["minute", 60_000],
  ];
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, ms] of units) {
    if (abs >= ms || unit === "minute") return rtf.format(Math.round(diff / ms), unit);
  }
  return "now";
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en", { month: "short", day: "numeric" });
}

export function pct(n: number, d: number): number {
  return d > 0 ? Math.round((n / d) * 100) : 0;
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

/** YYYY-MM-DD for an instant in the given IANA time zone. */
export function localDay(iso: string | Date, timeZone: string): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export function greeting(timeZone: string, now = new Date()): string {
  let hour = now.getUTCHours();
  try {
    hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hour12: false }).format(now));
  } catch {
    // fall back to UTC hour
  }
  return hour < 5 ? "Burning the midnight oil" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

/** Display name of the site a practice problem lives on. */
export function platformLabel(platform: string | null | undefined): string {
  switch (platform) {
    case "gfg": return "GeeksforGeeks";
    case "dsamaster": return "DSAMaster";
    case "takeuforward": return "takeUforward";
    default: return "LeetCode";
  }
}
