// Themes and personal display preferences. Shared by the server (layout, actions) and the browser.

export const THEMES = ["ocean", "rose", "midnight"] as const;
export type ThemeId = (typeof THEMES)[number];

export const THEME_META: Record<ThemeId, { name: string; blurb: string; color: string }> = {
  ocean: { name: "Ocean Blue", blurb: "Icy glass, electric blue", color: "#f3f7ff" },
  rose: { name: "Rose Pink", blurb: "Warm glass, rose accents", color: "#fff4f8" },
  midnight: { name: "Midnight Black", blurb: "Dark glass, soft glow", color: "#090a0f" },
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
export const THEME_BOOT_SCRIPT = `(function(){try{var d=document.documentElement;var t=localStorage.getItem('sv-theme');if(t==='dark')t='midnight';if(t!=='ocean'&&t!=='rose'&&t!=='midnight')t='ocean';d.dataset.theme=t;if(localStorage.getItem('sv-motion')==='reduced')d.dataset.motion='reduced';if(localStorage.getItem('sv-nav')==='rail')d.dataset.nav='rail';}catch(e){}})();`;

/** Applies a theme immediately in the browser and remembers it for the next first paint. */
export function applyTheme(theme: ThemeId) {
  const d = document.documentElement;
  d.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_META[theme].color);
  try { localStorage.setItem("sv-theme", theme); } catch { /* storage unavailable; attribute is applied */ }
}
