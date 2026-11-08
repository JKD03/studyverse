// Navigation destinations. A plain module (not "use client") so server pages such as /more and
// /search can read the list too.
import {
  Award, BarChart3, BookMarked, CalendarClock, ClipboardCheck, Coffee, Gauge, History, Home, Library, Map, Mic, PlayCircle, Settings,
  Shirt, Swords, Trophy, Users,
} from "lucide-react";

export const NAV = [
  { group: "Study", items: [
    { href: "/dashboard", label: "Home", icon: Home },
    { href: "/roadmap", label: "Roadmap", icon: Map },
    { href: "/problems", label: "Problems", icon: Library },
    { href: "/assess", label: "Assessments", icon: ClipboardCheck },
    { href: "/revision", label: "Revision", icon: CalendarClock },
    { href: "/videos", label: "Videos", icon: PlayCircle },
    { href: "/notebook", label: "Notebook", icon: BookMarked },
  ] },
  { group: "Together", items: [
    { href: "/study-room", label: "Study room", icon: Coffee },
    { href: "/compare", label: "Compare", icon: Users },
    { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
    { href: "/challenges", label: "Challenges", icon: Swords },
  ] },
  { group: "Progress", items: [
    { href: "/mock-interview", label: "Mock interviews", icon: Mic },
    { href: "/readiness", label: "Readiness", icon: Gauge },
    { href: "/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/achievements", label: "Achievements", icon: Award },
    { href: "/history", label: "History", icon: History },
  ] },
  { group: "You", items: [
    { href: "/characters", label: "Characters", icon: Shirt },
    { href: "/settings", label: "Settings", icon: Settings },
  ] },
];
