import type { LucideIcon } from "lucide-react";
import type { CompetitionData } from "@/lib/competition-view";
import type { CompetitionPeriod, DashboardWidget } from "@/lib/theme";
import type { LearningState } from "@/lib/types";

/** Everything the dashboard shows, already computed from real progress on the server. */
export interface DashboardData {
  me: { id: string; name: string };
  greeting: string;
  /** One line derived from the real battle state, e.g. how many points close the gap. */
  motivation: string;
  streak: { current: number; best: number };
  competition: CompetitionData;
  defaultPeriod: CompetitionPeriod;
  hidden: DashboardWidget[];
  /** The user's running focus session, if any. */
  studying: { goal: string | null } | null;
  stats: { label: string; value: string; hint: string; href: string; icon: LucideIcon }[];
  quests: { label: string; value: number; target: number; href: string }[];
  plan: string;
  next: null | {
    id: string; title: string; reason?: string; state: LearningState; mastery: number; lastVisited: string | null;
    track?: { code: string; title: string; color: string }; estimatedHours: number;
  };
  moreRecs: { id: string; title: string; reason?: string }[];
  quick: { href: string; label: string; icon: LucideIcon }[];
  revision: { dueNow: number; overdue: number; topics: { id: string; title: string; count: number }[] };
  partner: null | {
    name: string; avatarId: string | null; accessory: string | null; level: number;
    studying: { goal: string | null } | null;
    recent: { key: string; text: string; when: string }[];
  };
  challenges: { id: string; title: string; progress: number; target: number; xpReward: number }[];
  achievements: { key: string; title: string; icon: string; who: string; when: string }[];
}
