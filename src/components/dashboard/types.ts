import type { LucideIcon } from "lucide-react";

/** Everything the dashboard shows, already computed from real progress on the server. */
export interface DashboardData {
  me: { id: string; name: string; avatarId: string; accessory: string | null; decor: string[]; animated: boolean; reducedMotion: boolean };
  greeting: string;
  character: { name: string; personality: string };
  /** The user's running focus session, if any. */
  studying: { goal: string | null } | null;
  level: { level: number; current: number; needed: number; xp: number };
  streak: { current: number; best: number };
  roadmap: { done: number; total: number };
  next: { id: string; title: string; reason?: string; track?: { code: string; title: string; color: string } } | null;
  moreRecs: { id: string; title: string; reason?: string }[];
  plan: string;
  quests: { label: string; value: number; target: number; href: string }[];
  quick: { href: string; label: string; meta: string; icon: LucideIcon }[];
  tracks: { id: string; code: string; title: string; color: string; done: number; total: number }[];
  revision: { dueNow: number; overdue: number; topics: { id: string; title: string; count: number }[] };
  week: { solved: number; solvedGoal: number; focus: number; focusGoal: number };
  partner: null | {
    name: string; avatarId: string | null; accessory: string | null; level: number;
    studying: { goal: string | null } | null; weekXp: number;
  };
  myWeekXp: number;
  leads: { weekly: string | null; lifetime: string | null; myTopics: number; partnerTopics: number };
  challenges: { id: string; title: string; description: string; progress: number; target: number; xpReward: number; endsAt: string }[];
  achievements: { key: string; title: string; icon: string; who: string; when: string }[];
}
