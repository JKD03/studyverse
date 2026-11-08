"use client";

import { usePathname } from "next/navigation";
import { LinkTabs } from "@/components/ui/tabs";

export function TopicTabs({ topicId, counts }: { topicId: string; counts: { practice: number; revise: number; notebook?: number } }) {
  const path = usePathname();
  const base = `/topics/${topicId}`;
  const tabs = [
    { href: base, label: "Overview" },
    { href: `${base}/read`, label: "Read" },
    { href: `${base}/watch`, label: "Watch" },
    { href: `${base}/practice`, label: "Practice", count: counts.practice || undefined },
    { href: `${base}/test`, label: "Test" },
    { href: `${base}/revise`, label: "Revise", count: counts.revise || undefined },
    { href: `${base}/notebook`, label: "Notebook", count: counts.notebook || undefined },
    { href: `${base}/compete`, label: "Compete" },
  ];
  return <LinkTabs tabs={tabs} active={path} label="Topic sections" />;
}
