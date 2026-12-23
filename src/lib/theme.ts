import { prefersReducedMotion } from "./motion";

// Themes and personal display preferences. Shared by the server (layout, actions) and the browser.

export const THEMES = ["ocean", "rose", "midnight"] as const;
export type ThemeId = (typeof THEMES)[number];

export const THEME_META: Record<ThemeId, { name: string; blurb: string; color: string }> = {
  ocean: { name: "Ocean Blue", blurb: "Clear glass, morning sky", color: "#e9f0fc" },
  rose: { name: "Rose Pink", blurb: "Blush glass, sunset light", color: "#fdeff5" },
  midnight: { name: "Midnight Black", blurb: "Smoked glass, soft glow", color: "#090a0f" },
};

/** Older profiles saved "light" / "dark"; they map onto Ocean and Midnight. Anything unknown is Ocean. */
export function normalizeTheme(t: unknown): ThemeId {
  if (t === "dark") return "midnight";
  return (THEMES as readonly unknown[]).includes(t) ? (t as ThemeId) : "ocean";
}

export interface PetPrefs { visible: boolean; speech: boolean; idle: boolean }
export const DEFAULT_PET: PetPrefs = { visible: true, speech: true, idle: true };

export type CompetitionPeriod = "week" | "all";
export const DASHBOARD_WIDGETS = ["heatmap", "skills", "revision", "achievements", "partner"] as const;
export type DashboardWidget = (typeof DASHBOARD_WIDGETS)[number];
export interface DashboardPrefs { period: CompetitionPeriod; hidden: DashboardWidget[] }
export const DEFAULT_DASHBOARD: DashboardPrefs = { period: "week", hidden: [] };

export function petPrefs(p: { pet?: Partial<PetPrefs> } | null | undefined): PetPrefs {
  return { ...DEFAULT_PET, ...(p?.pet ?? {}) };
}

export function dashboardPrefs(p: { dashboard?: { period?: string; hidden?: string[] } } | null | undefined): DashboardPrefs {
  const d = p?.dashboard ?? {};
  return {
    period: d.period === "all" ? "all" : "week",
    hidden: (d.hidden ?? []).filter((w): w is DashboardWidget => (DASHBOARD_WIDGETS as readonly string[]).includes(w)),
  };
}

/**
 * Runs before first paint (inlined in the root layout) so the saved theme never flashes. Mirrors
 * normalizeTheme; the server-saved preference overwrites it once the app shell mounts.
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var d=document.documentElement;var t=localStorage.getItem('sv-theme');if(t==='dark')t='midnight';if(t!=='ocean'&&t!=='rose'&&t!=='midnight')t='ocean';d.dataset.theme=t;if(localStorage.getItem('sv-motion')==='reduced')d.dataset.motion='reduced';else if(localStorage.getItem('sv-motion-device')==='full')d.dataset.motion='full';var g=localStorage.getItem('sv-glass');if(g==='full'||g==='solid')d.dataset.glass=g;if(localStorage.getItem('sv-nav')==='rail')d.dataset.nav='rail';}catch(e){}})();`;

/** Glass transparency on this device: follow the OS, always clear, or always solid. */
export type GlassMode = "auto" | "full" | "solid";

export function applyGlass(mode: GlassMode) {
  const d = document.documentElement;
  if (mode === "auto") delete d.dataset.glass; else d.dataset.glass = mode;
  try { localStorage.setItem("sv-glass", mode); } catch { /* storage unavailable; attribute is applied */ }
}

/**
 * Applies a theme, spreading it out from `origin` (the control that was pressed) where the browser
 * supports view transitions. The attribute changes either way.
 */
export function spreadTheme(theme: ThemeId, origin: Element | null) {
  const d = document.documentElement;
  if (!origin || !document.startViewTransition || prefersReducedMotion()) { applyTheme(theme); return; }
  const b = origin.getBoundingClientRect();
  d.style.setProperty("--vt-x", `${Math.round(b.left + b.width / 2)}px`);
  d.style.setProperty("--vt-y", `${Math.round(b.top + b.height / 2)}px`);
  // A second press before this one ends skips the first; its promises reject, which is fine.
  const vt = document.startViewTransition(() => applyTheme(theme));
  vt.ready.catch(() => {});
  vt.finished.catch(() => {});
}

/** Applies a theme immediately in the browser and remembers it for the next first paint. */
export function applyTheme(theme: ThemeId) {
  const d = document.documentElement;
  d.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_META[theme].color);
  try { localStorage.setItem("sv-theme", theme); } catch { /* storage unavailable; attribute is applied */ }
}
