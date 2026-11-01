import {
  Award, Brain, Calendar, Check, Crown, Flag, Flame, Gem, Heart, Hourglass, Map, Medal, Mic, Mountain, RefreshCw,
  Rocket, Sparkles, Sprout, Star, Sun, Swords, Target, Timer, Trophy, Users, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  sprout: Sprout, star: Star, flame: Flame, check: Check, medal: Medal, trophy: Trophy, crown: Crown, flag: Flag,
  map: Map, gem: Gem, sparkles: Sparkles, sun: Sun, calendar: Calendar, mountain: Mountain, refresh: RefreshCw,
  brain: Brain, target: Target, timer: Timer, hourglass: Hourglass, mic: Mic, users: Users, rocket: Rocket,
  heart: Heart, swords: Swords,
};

export function AchievementIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Award;
  return <Icon className={className} aria-hidden />;
}
