import { LinkTabs } from "@/components/ui/tabs";

const TABS = [
  { href: "/roadmap", label: "12-week plan" },
  { href: "/roadmap/a2z", label: "Striver’s A2Z" },
  { href: "/roadmap/topics", label: "All topics" },
];

/** The roadmap's three views. Sits in the page header's actions slot. */
export function RoadmapTabs({ active }: { active: "/roadmap" | "/roadmap/a2z" | "/roadmap/topics" }) {
  return <LinkTabs label="Roadmap views" tabs={TABS} active={active} className="max-w-[calc(100%+2rem)]" />;
}
