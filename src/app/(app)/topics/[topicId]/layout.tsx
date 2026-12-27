import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock } from "lucide-react";
import { getTopicContext } from "@/lib/data/topic";
import { getMarks } from "@/lib/data/marks";
import { CharacterSvg } from "@/components/characters/character-svg";
import { StateBadge } from "@/components/ui/primitives";
import { TopicTabs } from "./topic-tabs";

export async function generateMetadata({ params }: LayoutProps<"/topics/[topicId]">) {
  const { topicId } = await params;
  const t = await getTopicContext(topicId);
  return { title: t?.topic.title ?? "Topic" };
}

export default async function TopicLayout({ params, children }: LayoutProps<"/topics/[topicId]">) {
  const { topicId } = await params;
  const t = await getTopicContext(topicId);
  if (!t) notFound();
  const { topic, track, ctx, mine, partnerProgress } = t;
  const { marks } = await getMarks(topicId);
  const index = t.cur.topicsByTrack(track.id).findIndex((x) => x.id === topic.id);

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1 text-sm font-bold">
        <Link href="/roadmap/topics" className="text-secondary-500">Roadmap</Link><span className="text-muted">/</span>
        <Link href={`/tracks/${track.id}`} className="text-secondary-500">{track.title}</Link>
      </nav>
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-bold text-primary-500">
            {track.code}{index + 1} · {topic.kind === "case_study" ? "Case study" : topic.kind === "exercise" ? "Machine-coding exercise" : topic.kind === "pattern" ? "Pattern" : "Concept"}
          </p>
          <h1 className="font-display text-title-1 font-semibold leading-tight sm:text-display">{topic.title}</h1>
          <p className="mt-1.5 max-w-2xl text-muted">{topic.summary}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2"><CharacterSvg id={ctx.me.avatar_id} size={26} /><StateBadge state={mine?.state ?? "not_started"} /></div>
          {ctx.partner && <div className="flex items-center gap-2"><CharacterSvg id={ctx.partner.avatar_id} size={26} /><StateBadge state={partnerProgress?.state ?? "not_started"} /></div>}
          <span className="flex items-center gap-1 text-xs text-muted"><Clock className="size-3" /> ~{topic.estimated_hours}h</span>
        </div>
      </header>
      <TopicTabs topicId={topic.id} counts={{ practice: t.links.length, revise: t.revisions.length, notebook: marks.length }} />
      {children}
    </>
  );
}
